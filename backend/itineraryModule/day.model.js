import { DataTypes } from 'sequelize';

const Days = {
    itineraryId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    dayIndex: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
};

export default Days;