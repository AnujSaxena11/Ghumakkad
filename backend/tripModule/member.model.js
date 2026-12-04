import { DataTypes } from "sequelize";

const TripMembers = {
    userId:{
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true
    },
    tripId:{
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true
    },
    role:{
        type: DataTypes.ENUM("admin", "member"),
        defaultValue: "member"
    }
}

export default TripMembers;