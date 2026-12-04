import express from "express";
import {
    getAllAiTrips,
    getAiTripById,
    saveAiTrip,
    updateAiTrip,
    deleteAiTrip
} from "./aiTrip.controller.js";

const router = express.Router();

router.get("/", getAllAiTrips);
router.get("/:id", getAiTripById);
router.post("/", saveAiTrip);
router.put("/:id", updateAiTrip);
router.delete("/:id", deleteAiTrip);

export default router;
