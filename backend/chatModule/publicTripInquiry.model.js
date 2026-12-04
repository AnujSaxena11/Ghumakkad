import { DataTypes } from "sequelize";

export const publicTripInquiryConversationDefinition = {
    tripId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    visitorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    adminId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
};

export const publicTripInquiryMessageDefinition = {
    conversationId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    senderId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
};
