package bg.deuce.group.web;

import bg.deuce.group.domain.GroupSummary;
import bg.deuce.group.service.GroupService;
import bg.deuce.user.service.UserService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The groups the signed-in player belongs to. */
@RestController
@RequestMapping("/api/me/groups")
public class MyGroupsController {

  private final UserService userService;
  private final GroupService groupService;

  public MyGroupsController(UserService userService, GroupService groupService) {
    this.userService = userService;
    this.groupService = groupService;
  }

  @GetMapping
  public List<GroupSummary> list(@AuthenticationPrincipal Jwt jwt) {
    Long userId = userService.getByTokenSubject(jwt.getSubject()).id();
    return groupService.listGroupsOf(userId);
  }
}
