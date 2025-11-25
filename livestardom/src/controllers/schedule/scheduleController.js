const Schedule = require("../../models/Schedule");

async function getUpcoming(req, res) {
  try {
    const { limit, page, sort, category, tag } = req.query;
    const result = await Schedule.getUpcomingSchedules({
      limit,
      page,
      sort,
      category,
      tag,
    });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getByChannel(req, res) {
  try {
    const { limit, page, sort, includeCompleted } = req.query;
    const result = await Schedule.getSchedulesByChannel(req.params.id, {
      limit,
      page,
      sort,
      includeCompleted: includeCompleted === "true",
    });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getById(req, res) {
  try {
    const schedule = await Schedule.getScheduleById(req.params.id);
    res.json({ success: true, data: schedule });
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
}

module.exports = { getUpcoming, getByChannel, getById };
