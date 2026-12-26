import { validateInput } from "../validators/search.validator.js";
import { executeSearch } from "../services/search.service.js";
import { exportToCsv } from "../utils/csv.js";

export async function searchController(req, res) {
  try {
    // Validate incoming request.
    const input = validateInput(req.body);

    // Execute Telegram searches.
    const result = await executeSearch(input);

    // Export results to CSV.
    const csvFile = await exportToCsv(result.results);

    return res.status(200).json({
      success: true,
      message: "Telegram search completed.",
      data: result,
      csvFile,
    });
  } catch (error) {
    if (
      error.message.includes("must be") ||
      error.message.includes("Invalid")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Search controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
}
