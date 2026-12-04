import { Sequelize } from 'sequelize';
import userAuthModel from '../authModule/auth.model.js';
import authSessionModel from '../authModule/sessions.model.js';
import tripModel from '../tripModule/trip.model.js';
import tripMemberModel from '../tripModule/member.model.js';
import tripRequestModel from '../tripModule/request.model.js';
import chatMessageDefinition from '../chatModule/chat.model.js';
import { publicTripInquiryConversationDefinition, publicTripInquiryMessageDefinition } from '../chatModule/publicTripInquiry.model.js';
import expenseDataDef from '../expenseModule/expense.model.js';
import memberModel from '../expenseModule/member.model.js';
import settlementModel from '../expenseModule/settlement.model.js';
import documentModel from '../documentModule/document.model.js';
import tripPhotoModel from '../tripPhotoModule/tripPhoto.model.js';
import budgetsModel from '../budgetModule/buget.model.js';
import budgetQuesModel from '../budgetModule/question.model.js';
import destinationsModel from '../destinationModule/destination.model.js';
import destinationQuesModel from '../destinationModule/question.model.js';
import itineraryModel from '../itineraryModule/itinerary.model.js';
import daysModel from '../itineraryModule/day.model.js';
import slotsModel from '../itineraryModule/slot.model.js';
import notificationModel from '../notificationModule/notification.model.js';

// const localUrl = process.env.LOCAL_DATABASE_URL || "postgres://postgres@127.0.0.1:5432/tourism_db";
const dbUrl = process.env.DATABASE_URL;
let dbUrlProtocol;
try {
    dbUrlProtocol = dbUrl && new URL(dbUrl).protocol;
} catch {
    throw new Error("DB_URL is invalid; set it to the full PostgreSQL URL starting with postgres:// or postgresql://");
}
if (!["postgres:", "postgresql:"].includes(dbUrlProtocol)) {
    throw new Error("DB_URL is missing or invalid; set it to the full PostgreSQL URL starting with postgres:// or postgresql://");
}

export const sequelize = new Sequelize(dbUrl, {
    dialect: "postgres",
    logging: false,
    pool: {
        max: 10,
        min: 0,
        acquire: 30000,
        idle: 10000
    },
    dialectOptions: {
        ssl: {
            require: true,
            rejectUnauthorized: true
        }
    }
});


// Core Authentication Models
export const userAuth = sequelize.define('UserAuth', userAuthModel, { timestamps: true });
export const authSession = sequelize.define('authSession', authSessionModel, { timestamps: true });

// Trip Models
export const Trips = sequelize.define('Trips', tripModel, { timestamps: true });
export const TripMembers = sequelize.define('TripMembers', tripMemberModel, { timestamps: true });
export const TripJoinRequests = sequelize.define('TripJoinRequests', tripRequestModel, { timestamps: true });

// Chat Models
export const chatMessages = sequelize.define('ChatMessages', chatMessageDefinition, { timestamps: true });
export const ChatMessages = chatMessages; // Alias for compatibility
export const PublicTripInquiryConversations = sequelize.define('PublicTripInquiryConversations', publicTripInquiryConversationDefinition, { timestamps: true });
export const PublicTripInquiryMessages = sequelize.define('PublicTripInquiryMessages', publicTripInquiryMessageDefinition, { timestamps: true });

// Expense Models
export const Expenses = sequelize.define('Expenses', expenseDataDef, { timestamps: true });
export const ExpenseMembers = sequelize.define('ExpenseMembers', memberModel, { timestamps: true });
export const ExpenseSettlements = sequelize.define('ExpenseSettlements', settlementModel, { timestamps: true });

// Document & Photo Models
export const Documents = sequelize.define('Documents', documentModel, { timestamps: true });
export const TripPhotos = sequelize.define('TripPhotos', tripPhotoModel, { timestamps: true });

// Notification Model (Cloud & Production Realtime Store)
export const Notifications = sequelize.define('Notifications', notificationModel, { timestamps: true });

// Budget, Destination, Itinerary Models
export const Budgets = sequelize.define('Budgets', budgetsModel, { timestamps: true });
export const BudgetQuestions = sequelize.define('BudgetQuestions', budgetQuesModel, { timestamps: true });
export const Destinations = sequelize.define('Destinations', destinationsModel, { timestamps: true });
export const DestinationQuestions = sequelize.define('DestinationQuestions', destinationQuesModel, { timestamps: true });
export const Itinerary = sequelize.define('Itinerary', itineraryModel, { timestamps: true });
export const Days = sequelize.define('Days', daysModel, { timestamps: true });
export const Slots = sequelize.define('Slots', slotsModel, { timestamps: true });

// Associations
userAuth.hasMany(authSession, { foreignKey: 'userId' });
authSession.belongsTo(userAuth, { foreignKey: 'userId' });

Trips.hasMany(TripMembers, { foreignKey: 'tripId' });
TripMembers.belongsTo(Trips, { foreignKey: 'tripId' });

userAuth.hasMany(TripMembers, { foreignKey: 'userId' });
TripMembers.belongsTo(userAuth, { foreignKey: 'userId' });
TripMembers.belongsTo(userAuth, { foreignKey: 'userId', as: 'user' });

Trips.hasMany(TripJoinRequests, { foreignKey: 'tripId' });
TripJoinRequests.belongsTo(Trips, { foreignKey: 'tripId' });

userAuth.hasMany(TripJoinRequests, { foreignKey: 'userId' });
TripJoinRequests.belongsTo(userAuth, { foreignKey: 'userId' });

Trips.hasMany(chatMessages, { foreignKey: 'tripId' });
chatMessages.belongsTo(Trips, { foreignKey: 'tripId' });
chatMessages.belongsTo(userAuth, { foreignKey: 'senderId', as: 'sender' });
chatMessages.belongsTo(userAuth, { foreignKey: 'recipientId', as: 'recipient' });

PublicTripInquiryConversations.belongsTo(userAuth, { foreignKey: 'visitorId', as: 'visitor' });
PublicTripInquiryConversations.hasMany(PublicTripInquiryMessages, { foreignKey: 'conversationId', as: 'messages' });
PublicTripInquiryMessages.belongsTo(PublicTripInquiryConversations, { foreignKey: 'conversationId', as: 'conversation' });
PublicTripInquiryMessages.belongsTo(userAuth, { foreignKey: 'senderId', as: 'sender' });

userAuth.hasMany(Notifications, { foreignKey: 'userId' });
Notifications.belongsTo(userAuth, { foreignKey: 'userId' });

Trips.hasMany(Expenses, { foreignKey: 'tripId' });
Expenses.belongsTo(Trips, { foreignKey: 'tripId' });
Expenses.belongsTo(userAuth, { foreignKey: 'paidBy', as: 'payer' });

Expenses.hasMany(ExpenseMembers, { foreignKey: 'expenseId' });
ExpenseMembers.belongsTo(Expenses, { foreignKey: 'expenseId' });
ExpenseMembers.belongsTo(userAuth, { foreignKey: 'userId', as: 'user' });

Trips.hasMany(ExpenseSettlements, { foreignKey: 'tripId' });
ExpenseSettlements.belongsTo(Trips, { foreignKey: 'tripId' });
ExpenseSettlements.belongsTo(userAuth, { foreignKey: 'payerId', as: 'payer' });
ExpenseSettlements.belongsTo(userAuth, { foreignKey: 'receiverId', as: 'receiver' });

Trips.hasMany(Documents, { foreignKey: 'tripId' });
Documents.belongsTo(Trips, { foreignKey: 'tripId' });

Trips.hasMany(TripPhotos, { foreignKey: 'tripId' });
TripPhotos.belongsTo(Trips, { foreignKey: 'tripId' });
userAuth.hasMany(TripPhotos, { foreignKey: 'userId' });
TripPhotos.belongsTo(userAuth, { foreignKey: 'userId', as: 'uploader' });


export const connectDB = async () => {
    await sequelize.authenticate();
    console.log("DB connected successfully");
}

export default {
    sequelize,
    connectDB,
    userAuth,
    authSession,
    Trips,
    TripMembers,
    TripJoinRequests,
    chatMessages,
    ChatMessages,
    PublicTripInquiryConversations,
    PublicTripInquiryMessages,
    Expenses,
    ExpenseMembers,
    ExpenseSettlements,
    Documents,
    TripPhotos,
    Notifications,
};
