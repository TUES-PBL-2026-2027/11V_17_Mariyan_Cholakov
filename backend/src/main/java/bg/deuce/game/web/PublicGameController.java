package bg.deuce.game.web;

import bg.deuce.game.service.ShareCardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** What anyone holding a game's link may read, without signing in. */
@RestController
@RequestMapping("/api/public/games")
public class PublicGameController {

  private final ShareCardService shareCardService;

  public PublicGameController(ShareCardService shareCardService) {
    this.shareCardService = shareCardService;
  }

  @GetMapping("/{shareCode}")
  public ShareCardResponse shareCard(@PathVariable String shareCode) {
    return ShareCardResponse.from(shareCardService.get(shareCode));
  }
}
