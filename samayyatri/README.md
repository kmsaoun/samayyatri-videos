# Samay Yatri (Hindi) YouTube queue for Muse AI

From 30 Dec 2026 (Khaled): Buffer's free plan no longer posts to YouTube, so the Hindi YouTube Shorts are posted by **Muse AI**.
Instagram reels stay in Buffer.

* `youtube_uploads.json`: one entry per Short. An upload tool should post each entry with `"status": "ready"` to the **Samay Yatri**
  YouTube channel at `publish_at` (Europe/Copenhagen, at most one upload a day), then set it to `"posted"`.
* `video_url` links point at a fixed commit, so a file can never change under the same link.
* The English channel has its own queue: `english/uploads.json` on the `english-shorts` branch. Never mix the two.
