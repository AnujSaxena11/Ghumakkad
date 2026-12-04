import { TripMembers } from "../config/db.js";

const isTripMember = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const tripId = req.params.tripId;

        const member = await TripMembers.findOne({
            where: {
                userId,
                tripId
            }
        });

        if (!member) {
            return res.status(403).json({ error: "Access denied. You are not a member of this trip." });
        }

        req.tripMember = member;
        next();
    } catch (err) {
        next(err);
    }
};

export default isTripMember;
export { isTripMember };
