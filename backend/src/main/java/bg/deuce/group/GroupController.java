package bg.deuce.group;

import bg.deuce.user.UserService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/groups")
public class GroupController {

  private final UserService userService;
  private final GroupService groupService;

  public GroupController(UserService userService, GroupService groupService) {
    this.userService = userService;
    this.groupService = groupService;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public GroupResponse create(
      @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateGroupRequest request) {
    return GroupResponse.from(groupService.create(userId(jwt), request));
  }

  @GetMapping("/{id}")
  public GroupResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return GroupResponse.from(groupService.get(userId(jwt), id));
  }

  @PostMapping("/join/{inviteCode}")
  public GroupResponse join(@AuthenticationPrincipal Jwt jwt, @PathVariable String inviteCode) {
    return GroupResponse.from(groupService.join(userId(jwt), inviteCode));
  }

  @GetMapping("/{id}/members")
  public List<MemberResponse> members(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return groupService.listMembers(userId(jwt), id);
  }

  @PatchMapping("/{id}/members/{userId}")
  public MemberResponse changeRole(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @PathVariable Long userId,
      @Valid @RequestBody ChangeRoleRequest request) {
    return groupService.changeRole(userId(jwt), id, userId, request.role());
  }

  @DeleteMapping("/{id}/members/{userId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void removeMember(
      @AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable Long userId) {
    groupService.removeMember(userId(jwt), id, userId);
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).getId();
  }
}
