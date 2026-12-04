import { TripMembers } from "../config/db.js";

const isAdmin = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const tripId = req.params.tripId;

        const member = await TripMembers.findOne({
            where: {
                userId,
                tripId,
                role: "admin"
            }
        });

        if (!member) {
            return res.status(403).json({ error: "Access denied. Only trip admin can perform this action." });
        }

        next();
    } catch (err) {
        next(err);
    }
};

export default isAdmin;
export { isAdmin };
