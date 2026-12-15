// Routes/endpoints for the API

const express = require("express");
const router = express.Router();
const APIController = require("../controllers/APIController");
const { verifyToken } = require("../middleware/authMiddleware");
const { requireAdmin } = require("../middleware/adminMiddleware");

// Maintenance routes: refresh stored market data (admin only, see adminMiddleware)
router.post("/update-all-data", requireAdmin, APIController.updateAllData);
router.put("/update-data", requireAdmin, APIController.updateData);

// Route for getting technical data for a specific crypto
router.get("/technical-data/:symbol", verifyToken, async (req, res) => {
  try {
    const { symbol } = req.params;
    const data = await APIController.getTechnicalData(symbol);
    res.json(data);
  } catch (error) {
    console.error("Technical data error:", error);
    res.status(500).json({ error: "Failed to fetch technical data" });
  }
});

module.exports = router;
