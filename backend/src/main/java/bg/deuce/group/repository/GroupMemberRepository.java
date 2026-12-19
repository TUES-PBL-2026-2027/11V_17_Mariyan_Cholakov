package bg.deuce.group.repository;

import bg.deuce.group.domain.GroupMember;
import bg.deuce.group.domain.GroupRole;
import bg.deuce.group.domain.GroupSummary;
import bg.deuce.group.domain.Member;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GroupMemberRepository extends JpaRepository<GroupMember, Long> {

  boolean existsByGroupIdAndUserId(Long groupId, Long userId);

  Optional<GroupMember> findByGroupIdAndUserId(Long groupId, Long userId);

  long countByGroupId(Long groupId);

  long countByGroupIdAndRole(Long groupId, GroupRole role);

  @Query(
      """
      SELECT new bg.deuce.group.domain.Member(m.userId, u.displayName, m.role, m.createdAt)
      FROM GroupMember m JOIN User u ON u.id = m.userId
      WHERE m.groupId = :groupId AND m.userId = :userId
      """)
  Optional<Member> findMember(@Param("groupId") Long groupId, @Param("userId") Long userId);

  // Names come from the users table in the same query, so listing members costs one query no
  // matter how many there are. Admins first, then in the order people joined.
  @Query(
      """
      SELECT new bg.deuce.group.domain.Member(m.userId, u.displayName, m.role, m.createdAt)
      FROM GroupMember m JOIN User u ON u.id = m.userId
      WHERE m.groupId = :groupId
      ORDER BY CASE WHEN m.role = bg.deuce.group.domain.GroupRole.ADMIN THEN 0 ELSE 1 END,
               m.createdAt, m.id
      """)
  List<Member> findMembers(@Param("groupId") Long groupId);

  // The member count is a subquery, so one query returns every group of the user.
  @Query(
      """
      SELECT new bg.deuce.group.domain.GroupSummary(g.id, g.name, m.role,
        (SELECT count(x) FROM GroupMember x WHERE x.groupId = g.id))
      FROM GroupMember m JOIN PlayerGroup g ON g.id = m.groupId
      WHERE m.userId = :userId
      ORDER BY g.name, g.id
      """)
  List<GroupSummary> findGroupsOf(@Param("userId") Long userId);

  void deleteByGroupId(Long groupId);
}
