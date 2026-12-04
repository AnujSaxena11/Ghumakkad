import { DataTypes } from 'sequelize';

const Destinations = {
  tripId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  destination: {
    type: DataTypes.STRING,
    allowNull: false
  },
  reason: {
    type: DataTypes.STRING,
    allowNull: false
  }
};

export default Destinations;