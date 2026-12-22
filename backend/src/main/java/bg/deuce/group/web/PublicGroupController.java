package bg.deuce.group.web;

import bg.deuce.group.domain.GroupPreview;
import bg.deuce.group.service.GroupService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** What anyone holding a group's invite code may read, without signing in. */
@RestController
@RequestMapping("/api/public/groups")
public class PublicGroupController {

  private final GroupService groupService;

  public PublicGroupController(GroupService groupService) {
    this.groupService = groupService;
  }

  @GetMapping("/{inviteCode}")
  public GroupPreview preview(@PathVariable String inviteCode) {
    return groupService.preview(inviteCode);
  }
}
