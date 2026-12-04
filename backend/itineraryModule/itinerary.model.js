import { DataTypes } from 'sequelize';

const Itinerary = {
  tripId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
};

export default Itinerary;