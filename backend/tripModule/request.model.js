import { DataTypes } from "sequelize";

const TripJoinRequests = {
    userId:{
        type: DataTypes.INTEGER,
        allowNull: false
    },
    tripId:{
        type: DataTypes.INTEGER,
        allowNull: false
    },
    type:{
        type: DataTypes.ENUM("code", "public"),
        defaultValue: "code"
    },
    status:{
        type: DataTypes.ENUM("pending", "accepted", "declined"),
        allowNull: false,
        defaultValue: "pending"
    }
}

export default TripJoinRequests;