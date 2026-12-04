import { DataTypes } from 'sequelize';

const Trip = {
    name:{
        type: DataTypes.STRING,
        allowNull: false
    },
    desc:{
        type: DataTypes.STRING,
        allowNull: true
    },
    startingLocation:{
        type: DataTypes.STRING,
        allowNull: true
    },
    destination:{
        type: DataTypes.STRING,
        allowNull: true
    },
    joinCode:{
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    startDate:{
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    endDate:{
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    totalDays:{
        type: DataTypes.INTEGER,
        allowNull: false
    },
    ownerId:{
        type: DataTypes.INTEGER,
        allowNull: false
    },
    budgetId:{
        type: DataTypes.INTEGER,
        allowNull: true
    },
    destinationId:{
        type: DataTypes.INTEGER,
        allowNull: true
    },
    isPublic:{
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    maxPeople:{
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 1 }
    }
}

export default Trip;