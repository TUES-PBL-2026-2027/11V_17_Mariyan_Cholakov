package bg.deuce.group;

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
      SELECT new bg.deuce.group.MemberResponse(m.userId, u.displayName, m.role, m.createdAt)
      FROM GroupMember m JOIN User u ON u.id = m.userId
      WHERE m.groupId = :groupId AND m.userId = :userId
      """)
  Optional<MemberResponse> findMember(@Param("groupId") Long groupId, @Param("userId") Long userId);

  // Names come from the users table in the same query, so listing members costs one query no
  // matter how many there are. Admins first, then in the order people joined.
  @Query(
      """
      SELECT new bg.deuce.group.MemberResponse(m.userId, u.displayName, m.role, m.createdAt)
      FROM GroupMember m JOIN User u ON u.id = m.userId
      WHERE m.groupId = :groupId
      ORDER BY CASE WHEN m.role = bg.deuce.group.GroupRole.ADMIN THEN 0 ELSE 1 END,
               m.createdAt, m.id
      """)
  List<MemberResponse> findMembers(@Param("groupId") Long groupId);

  // The member count is a subquery, so one query returns every group of the user.
  @Query(
      """
      SELECT new bg.deuce.group.MyGroupResponse(g.id, g.name, m.role,
        (SELECT count(x) FROM GroupMember x WHERE x.groupId = g.id))
      FROM GroupMember m JOIN PlayerGroup g ON g.id = m.groupId
      WHERE m.userId = :userId
      ORDER BY g.name, g.id
      """)
  List<MyGroupResponse> findGroupsOf(@Param("userId") Long userId);
}
