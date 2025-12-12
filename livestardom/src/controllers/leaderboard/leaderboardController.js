const Channel = require("../../models/Channel");
const Stream = require("../../models/Stream");

async function getLeaderboard(req, res) {
  try {
    const category = req.query.category || "all";
    const sort = req.query.sort || "followers"; // followers | viewers | views
    const limit = Math.max(parseInt(req.query.limit || 50, 10), 1);

    const q = { isActive: true };
    if (category && category !== "all") q.category = category;

    let sortObj = { followers: -1 };
    if (sort === "views") sortObj = { totalViews: -1 };
    if (sort === "viewers") sortObj = { followers: -1 };

    const channels = await Channel.find(q)
      .select("name customURL banner category followers totalViews")
      .sort(sortObj)
      .limit(limit)
      .lean();

    const channelIds = channels.map((c) => String(c._id));
    const liveStreams = await Stream.find({
      channel: { $in: channelIds },
      isLive: true,
    })
      .select("channel viewers peakViewers")
      .lean();
    const liveMap = new Map(
      liveStreams.map((s) => [
        String(s.channel),
        { viewers: s.viewers || 0, peak: s.peakViewers || 0 },
      ])
    );

    const data = channels.map((c) => {
      const live = liveMap.get(String(c._id));
      return {
        id: String(c._id),
        name: c.name,
        customURL: c.customURL,
        avatar: c.banner || "",
        followers: Number(c.followers || 0),
        currentViewers: Number(live?.viewers || 0),
        peakViewers: Number(live?.peak || 0),
        totalViews: Number(c.totalViews || 0),
        category: c.category || "other",
      };
    });

    if (sort === "viewers") {
      data.sort((a, b) => b.currentViewers - a.currentViewers);
    }

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = { getLeaderboard };
