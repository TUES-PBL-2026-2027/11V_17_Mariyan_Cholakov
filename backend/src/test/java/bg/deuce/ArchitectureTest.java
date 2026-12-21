package bg.deuce;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.Architectures.layeredArchitecture;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.Dependency;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import jakarta.persistence.Entity;

/** Fails the build when a layer depends on one above it or two features depend on each other. */
@AnalyzeClasses(packages = "bg.deuce", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

  // Without this a class outside the four folders would escape the layer rule below.
  @ArchTest
  static final ArchRule everyFeatureClassBelongsToALayer =
      classes()
          .that()
          .resideOutsideOfPackages("bg.deuce", "bg.deuce.common")
          .should()
          .resideInAnyPackage("..web", "..service", "..domain", "..repository");

  @ArchTest
  static final ArchRule layersDependOneWay =
      layeredArchitecture()
          .consideringOnlyDependenciesInLayers()
          .layer("web")
          .definedBy("..web..")
          .layer("service")
          .definedBy("..service..")
          .layer("domain")
          .definedBy("..domain..")
          .layer("repository")
          .definedBy("..repository..")
          .whereLayer("web")
          .mayNotBeAccessedByAnyLayer()
          .whereLayer("service")
          .mayOnlyBeAccessedByLayers("web")
          .whereLayer("repository")
          .mayOnlyBeAccessedByLayers("service");

  @ArchTest
  static final ArchRule entitiesDoNotReachTheWeb =
      noClasses()
          .that()
          .resideInAPackage("..web..")
          .should()
          .dependOnClassesThat()
          .areAnnotatedWith(Entity.class);

  // A feature talks to another one through its service and domain only.
  @ArchTest
  static final ArchRule repositoriesStayInsideTheirFeature =
      classes().should(notUseAnotherFeaturesRepository());

  @ArchTest
  static final ArchRule featuresHaveNoCycles =
      slices().matching("bg.deuce.(*)..").should().beFreeOfCycles();

  private static ArchCondition<JavaClass> notUseAnotherFeaturesRepository() {
    DescribedPredicate<JavaClass> isRepository =
        DescribedPredicate.describe(
            "is a repository",
            (JavaClass c) ->
                c.getPackageName().startsWith("bg.deuce.")
                    && c.getPackageName().endsWith(".repository"));
    return new ArchCondition<>("not use another feature's repository") {
      @Override
      public void check(JavaClass origin, ConditionEvents events) {
        origin.getDirectDependenciesFromSelf().stream()
            .filter(dependency -> isRepository.test(dependency.getTargetClass()))
            .filter(dependency -> !sameFeature(dependency))
            .forEach(dependency ->
                events.add(SimpleConditionEvent.violated(origin, dependency.getDescription())));
      }
    };
  }

  private static boolean sameFeature(Dependency dependency) {
    return feature(dependency.getOriginClass()).equals(feature(dependency.getTargetClass()));
  }

  private static String feature(JavaClass javaClass) {
    return javaClass.getPackageName().split("\\.")[2];
  }
}
