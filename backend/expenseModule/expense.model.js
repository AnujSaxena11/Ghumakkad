import { DataTypes } from 'sequelize';

const expenseDataDef = {
    title: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "desc"
    },
    amount: {
        type: DataTypes.DECIMAL(10,2),
        allowNull: false
    },
    splitType: {
        type: DataTypes.ENUM('equal', 'custom'),
        allowNull: true
    },
    date: {
        type: DataTypes.DATEONLY,
        defaultValue: DataTypes.NOW
    },
    paidTo: {
        type: DataTypes.STRING,
        allowNull: true
    },
    paidBy: {
        type: DataTypes.INTEGER,
        foreignKey: true,
        allowNull: false,
    },
    tripId: {
        type: DataTypes.INTEGER,
        foreignKey: true,
        allowNull: false,
    },
};

export default expenseDataDef;