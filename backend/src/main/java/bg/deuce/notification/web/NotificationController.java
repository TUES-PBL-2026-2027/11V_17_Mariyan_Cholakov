package bg.deuce.notification.web;

import bg.deuce.notification.domain.NotificationPage;
import bg.deuce.notification.domain.NotificationView;
import bg.deuce.notification.service.NotificationService;
import bg.deuce.user.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

  private final UserService userService;
  private final NotificationService notificationService;

  public NotificationController(UserService userService, NotificationService notificationService) {
    this.userService = userService;
    this.notificationService = notificationService;
  }

  @GetMapping
  public NotificationPage list(@AuthenticationPrincipal Jwt jwt, NotificationListRequest request) {
    return notificationService.listOf(userId(jwt), request.toPaging());
  }

  @PostMapping("/{id}/read")
  public NotificationView markRead(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return notificationService.markRead(userId(jwt), id);
  }

  @PostMapping("/read-all")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void markAllRead(@AuthenticationPrincipal Jwt jwt) {
    notificationService.markAllRead(userId(jwt));
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
