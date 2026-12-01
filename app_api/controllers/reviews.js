const mongoose = require('mongoose');
const Loc = mongoose.model('Location');

// 평균 평점 계산 후 부모 다큐먼트에 저장
const doSetAverageRating = async (location) => {
  if (location.reviews && location.reviews.length > 0) {
    const count = location.reviews.length;
    const total = location.reviews.reduce((acc, { rating }) => {
      return acc + rating;
    }, 0);

    location.rating = parseInt(total / count, 10);

    try {
      await location.save();
      console.log(`Average rating updated to ${location.rating}`);
    } catch (err) {
      console.log(err);
    }
  }
};

// locationId로 location을 찾아 평균 평점 갱신
const updateAverageRating = async (locationId) => {
  try {
    const location = await Loc
      .findById(locationId)
      .select('rating reviews');
    if (location) {
      await doSetAverageRating(location);
    }
  } catch (err) {
    console.log(err);
  }
};

// 서브 다큐먼트(review) 추가 후 부모 저장
const doAddReview = async (req, res, location) => {
  if (!location) {
    return res
      .status(404)
      .json({ message: 'Location not found' });
  }

  const { author, rating, reviewText } = req.body;

  location.reviews.push({
    author,
    rating,
    reviewText
  });

  try {
    const updatedLocation = await location.save();
    await updateAverageRating(updatedLocation._id);
    const thisReview = updatedLocation.reviews.slice(-1).pop();
    res
      .status(201)
      .json(thisReview);
  } catch (err) {
    res
      .status(400)
      .json(err);
  }
};

// POST /locations/:locationid/reviews
const reviewsCreate = async (req, res) => {
  const locationId = req.params.locationid;

  if (!locationId) {
    return res
      .status(404)
      .json({ message: 'Location not found' });
  }

  try {
    const location = await Loc
      .findById(locationId)
      .select('reviews');
    await doAddReview(req, res, location);
  } catch (err) {
    res
      .status(400)
      .json(err);
  }
};

// GET /locations/:locationid/reviews/:reviewid
const reviewsReadOne = async (req, res) => {
  try {
    const location = await Loc
      .findById(req.params.locationid)
      .select('name reviews');
    if (!location) {
      return res.status(404).json({ message: 'location not found' });
    }
    const review = location.reviews.id(req.params.reviewid);
    if (!review) {
      return res.status(404).json({ message: 'review not found' });
    }
    res.status(200).json({
      location: { name: location.name, id: req.params.locationid },
      review
    });
  } catch (err) {
    res.status(400).json(err);
  }
};

// PUT /locations/:locationid/reviews/:reviewid
const reviewsUpdateOne = async (req, res) => {
  const { locationid, reviewid } = req.params;

  if (!locationid || !reviewid) {
    return res
      .status(404)
      .json({ message: 'Not found, locationid and reviewid are both required' });
  }

  try {
    const location = await Loc
      .findById(locationid)
      .select('reviews');

    if (!location) {
      return res
        .status(404)
        .json({ message: 'Location not found' });
    }

    if (location.reviews && location.reviews.length > 0) {
      const thisReview = location.reviews.id(reviewid);

      if (!thisReview) {
        return res
          .status(404)
          .json({ message: 'Review not found' });
      }

      thisReview.author = req.body.author;
      thisReview.rating = req.body.rating;
      thisReview.reviewText = req.body.reviewText;

      await location.save();
      await updateAverageRating(location._id);

      res
        .status(200)
        .json(thisReview);
    } else {
      res
        .status(404)
        .json({ message: 'No review to update' });
    }
  } catch (err) {
    res
      .status(400)
      .json(err);
  }
};

// DELETE /locations/:locationid/reviews/:reviewid
const reviewsDeleteOne = async (req, res) => {
  const { locationid, reviewid } = req.params;

  if (!locationid || !reviewid) {
    return res
      .status(404)
      .json({ message: 'Not found, locationid and reviewid are both required' });
  }

  try {
    const location = await Loc
      .findById(locationid)
      .select('reviews');

    if (!location) {
      return res
        .status(404)
        .json({ message: 'Location not found' });
    }

    if (location.reviews && location.reviews.length > 0) {
      if (!location.reviews.id(reviewid)) {
        return res
          .status(404)
          .json({ message: 'Review not found' });
      }

      location.reviews.pull(reviewid);
      await location.save();
      await updateAverageRating(location._id);

      res
        .status(204)
        .json(null);
    } else {
      res
        .status(404)
        .json({ message: 'No Review to delete' });
    }
  } catch (err) {
    res
      .status(400)
      .json(err);
  }
};

module.exports = {
  reviewsCreate,
  reviewsReadOne,
  reviewsUpdateOne,
  reviewsDeleteOne
};