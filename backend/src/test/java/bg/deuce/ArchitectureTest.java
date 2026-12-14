package bg.deuce;

import static com.tngtech.archunit.library.Architectures.layeredArchitecture;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ImportOption.DoNotIncludeTests;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

/** Fails the build when a layer depends on one above it or two features depend on each other. */
@AnalyzeClasses(packages = "bg.deuce", importOptions = DoNotIncludeTests.class)
class ArchitectureTest {

  // Layers are optional until the first feature adds them.
  @ArchTest
  static final ArchRule layersDependOneWay =
      layeredArchitecture()
          .consideringOnlyDependenciesInLayers()
          .withOptionalLayers(true)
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
  static final ArchRule featuresHaveNoCycles =
      slices().matching("bg.deuce.(*)..").should().beFreeOfCycles();
}
