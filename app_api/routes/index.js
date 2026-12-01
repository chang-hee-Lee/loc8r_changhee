const express = require('express');
const router = express.Router();
const { expressjwt: jwt } = require('express-jwt');
const auth = jwt({
  secret: process.env.JWT_SECRET,
  algorithms: ['HS256'] // default algorithm
  // userProperty: 'payload' -> express-jwt 버전업으로 동작 안 함, 기본값 req.auth 사용
});
router.use((req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      const plain = typeof body.toObject === 'function' ? body.toObject() : body;
      return originalJson({ student: '2022810058_이창희', ...plain });
    }
    if (Array.isArray(body)) {
      return originalJson(body.map(item => {
        const plain = item && typeof item.toObject === 'function' ? item.toObject() : item;
        return (plain && typeof plain === 'object') ? { student: '2022810058_이창희', ...plain } : plain;
      }));
    }
    return originalJson(body);
  };
  next();
});
const ctrlLocations = require('../controllers/locations');
const ctrlReviews = require('../controllers/reviews');
const ctrlAuth = require('../controllers/authentication');

// locations
router
  .route('/locations')
  .get(ctrlLocations.locationsListByDistance)
  .post(ctrlLocations.locationsCreate);

router
  .route('/locations/:locationid')
  .get(ctrlLocations.locationsReadOne)
  .put(ctrlLocations.locationsUpdateOne)
  .delete(ctrlLocations.locationsDeleteOne);

// reviews
router
  .route('/locations/:locationid/reviews')
  .post(auth, ctrlReviews.reviewsCreate);

router
  .route('/locations/:locationid/reviews/:reviewid')
  .get(ctrlReviews.reviewsReadOne)
  .put(auth, ctrlReviews.reviewsUpdateOne)
  .delete(auth, ctrlReviews.reviewsDeleteOne);

router.post('/register', ctrlAuth.register);
router.post('/login', ctrlAuth.login);

module.exports = router;
