const mongoose = require('mongoose');
const Loc = mongoose.model('Location');

// GET /locations?lng=..&lat=..
const locationsListByDistance = async (req, res) => {
  const lng = parseFloat(req.query.lng);
  const lat = parseFloat(req.query.lat);

  if (isNaN(lng) || isNaN(lat)) {
    return res
      .status(404)
      .json({ message: 'lng and lat query parameters are required' });
  }

  const near = {
    type: 'Point',
    coordinates: [lng, lat]
  };
  const geoOptions = {
  distanceField: 'distance.calculated',
  key: 'coords',
  spherical: true,
  maxDistance: parseFloat(req.query.maxDistance)
};

  try {
    const results = await Loc.aggregate([
      { $geoNear: { near, ...geoOptions } }, { $limit: 10 }
    ]);
    const locations = results.map(result => ({
      _id: result._id,
      name: result.name,
      address: result.address,
      rating: result.rating,
      facilities: result.facilities,
      distance: `${result.distance.calculated.toFixed()}`
    }));
    res.status(200).json(locations);
  } catch (err) {
    res.status(404).json({ message: err.message });
  }
};

// POST /locations   <- 11-1
const locationsCreate = async (req, res) => {
  try {
    const location = await Loc.create({
      name: req.body.name,
      address: req.body.address,
      facilities: req.body.facilities.split(','),
      coords: {
        type: 'Point',
        coordinates: [
          parseFloat(req.body.lng),
          parseFloat(req.body.lat)
        ]
      },
      openingTimes: [
        {
          days: req.body.days1,
          opening: req.body.opening1,
          closing: req.body.closing1,
          closed: req.body.closed1
        },
        {
          days: req.body.days2,
          opening: req.body.opening2,
          closing: req.body.closing2,
          closed: req.body.closed2
        }
      ]
    });
    res.status(201).json(location);
  } catch (err) {
    res.status(400).json(err);
  }
};

// GET /locations/:locationid
const locationsReadOne = async (req, res) => {
  try {
    const location = await Loc.findById(req.params.locationid);
    if (!location) {
      return res.status(404).json({ message: 'locationid not found' });
    }
    res.status(200).json(location);
  } catch (err) {
    res.status(404).json(err);
  }
};

// PUT /locations/:locationid   <- 11-3
const locationsUpdateOne = async (req, res) => {
  if (!req.params.locationid) {
    return res
      .status(404)
      .json({ message: 'Not found, locationid is required' });
  }

  try {
    const location = await Loc
      .findById(req.params.locationid)
      .select('-reviews -rating');

    if (!location) {
      return res
        .status(404)
        .json({ message: 'locationid not found' });
    }

    location.name = req.body.name;
    location.address = req.body.address;
    location.facilities = req.body.facilities.split(',');
    location.coords = {
      type: 'Point',
      coordinates: [
        parseFloat(req.body.lng),
        parseFloat(req.body.lat)
      ]
    };
    location.openingTimes = [
      {
        days: req.body.days1,
        opening: req.body.opening1,
        closing: req.body.closing1,
        closed: req.body.closed1
      },
      {
        days: req.body.days2,
        opening: req.body.opening2,
        closing: req.body.closing2,
        closed: req.body.closed2
      }
    ];

    const loc = await location.save();
    res.status(200).json(loc);
  } catch (err) {
    res.status(400).json(err);
  }
};

// DELETE /locations/:locationid   <- 11-4 (Listing 6.11)
const locationsDeleteOne = async (req, res) => {
  const { locationid } = req.params;

  if (!locationid) {
    return res
      .status(404)
      .json({ message: 'No Location' });
  }

  try {
    const location = await Loc.findByIdAndDelete(locationid);

    if (!location) {
      return res
        .status(404)
        .json({ message: 'locationid not found' });
    }

    res
      .status(204)
      .json(null);
  } catch (err) {
    res
      .status(404)
      .json(err);
  }
};

module.exports = {
  locationsListByDistance,
  locationsCreate,
  locationsReadOne,
  locationsUpdateOne,
  locationsDeleteOne
};