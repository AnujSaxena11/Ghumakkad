import { DataTypes } from 'sequelize';

const expenseSettlementDef = {
    tripId:{
        type: DataTypes.INTEGER,
        foreignKey: true
    },
    payerId:{
        type: DataTypes.INTEGER,
        foreignKey: true,
        allowNull: false
    },
    receiverId:{
        type: DataTypes.INTEGER,
        foreignKey: true,
        allowNull: false
    },
    amount:{
        type: DataTypes.DECIMAL(10,2),
        allowNull: false
    },
    status:{
        type: DataTypes.ENUM('pending','completed', 'rejected'),
        defaultValue: 'pending'
    },
    clearedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    confirmedAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
};
export default expenseSettlementDef;