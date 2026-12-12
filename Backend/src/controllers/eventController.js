const Event = require('../models/Event');
const {
  isValidObjectId,
  isNonEmptyString,
  isPositiveWholeNumber,
  isNonNegativeInteger,
  isNonNegativeNumber,
  isValidDateInput,
  escapeRegex,
} = require('../utils/validators');

function validateEventPayload(body, { partial = false } = {}) {
  const stringFields = ['eventCode', 'name', 'venue', 'category'];
  for (const field of stringFields) {
    if (!partial || body[field] !== undefined) {
      if (!isNonEmptyString(body[field])) {
        return `${field} must be a non-empty string`;
      }
    }
  }

  if (!partial || body.dateTime !== undefined) {
    if (!isValidDateInput(body.dateTime)) {
      return 'dateTime must be a valid date';
    }
  }

  if (!partial || body.ticketPrice !== undefined) {
    if (!isNonNegativeNumber(body.ticketPrice)) {
      return 'ticketPrice must be a non-negative number';
    }
  }

  if (!partial || body.seatsAvailable !== undefined) {
    if (!isNonNegativeInteger(body.seatsAvailable)) {
      return 'seatsAvailable must be a non-negative integer';
    }
  }

  return null;
}

async function createEvent(req, res, next) {
  try {
    const body = req.body || {};
    const validationError = validateEventPayload(body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const eventCode = req.body.eventCode.trim();
    const existing = await Event.findOne({ eventCode });
    if (existing) {
      return res.status(409).json({ error: 'Event code already exists' });
    }

    const event = await Event.create({
      eventCode,
      name: req.body.name.trim(),
      venue: req.body.venue.trim(),
      category: req.body.category.trim().toLowerCase(),
      dateTime: new Date(req.body.dateTime),
      ticketPrice: req.body.ticketPrice,
      seatsAvailable: req.body.seatsAvailable,
    });

    return res.status(201).json({ event: event.toDTO() });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Event code already exists' });
    }
    return next(err);
  }
}

async function getUpcomingEvents(req, res, next) {
  try {
    const events = await Event.find({ dateTime: { $gt: new Date() } }).sort({
      dateTime: 1,
    });
    return res.status(200).json({ events: events.map((e) => e.toDTO()) });
  } catch (err) {
    return next(err);
  }
}

async function searchEvents(req, res, next) {
  try {
    const { name, venue, category, startDate, endDate, minPrice, maxPrice } =
      req.query;
    const filter = { dateTime: { $gt: new Date() } };

    if (isNonEmptyString(name)) {
      filter.name = { $regex: escapeRegex(name.trim()), $options: 'i' };
    }
    if (isNonEmptyString(venue)) {
      filter.venue = { $regex: escapeRegex(venue.trim()), $options: 'i' };
    }
    if (isNonEmptyString(category)) {
      filter.category = {
        $regex: `^${escapeRegex(category.trim())}$`,
        $options: 'i',
      };
    }

    if (startDate !== undefined) {
      if (!isValidDateInput(startDate)) {
        return res.status(400).json({ error: 'Invalid startDate' });
      }
      filter.dateTime.$gte = new Date(startDate);
    }
    if (endDate !== undefined) {
      if (!isValidDateInput(endDate)) {
        return res.status(400).json({ error: 'Invalid endDate' });
      }
      filter.dateTime.$lte = new Date(endDate);
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.ticketPrice = {};
      if (minPrice !== undefined) {
        const min = Number(minPrice);
        if (!Number.isFinite(min) || min < 0) {
          return res.status(400).json({ error: 'Invalid minPrice' });
        }
        filter.ticketPrice.$gte = min;
      }
      if (maxPrice !== undefined) {
        const max = Number(maxPrice);
        if (!Number.isFinite(max) || max < 0) {
          return res.status(400).json({ error: 'Invalid maxPrice' });
        }
        filter.ticketPrice.$lte = max;
      }
    }

    const events = await Event.find(filter).sort({ dateTime: 1 });
    return res.status(200).json({ events: events.map((e) => e.toDTO()) });
  } catch (err) {
    return next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid event ID' });
    }

    const body = req.body || {};
    const validationError = validateEventPayload(body, { partial: true });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (req.body.eventCode !== undefined) {
      const trimmedCode = req.body.eventCode.trim();
      const duplicate = await Event.findOne({
        eventCode: trimmedCode,
        _id: { $ne: id },
      });
      if (duplicate) {
        return res.status(409).json({ error: 'Event code already exists' });
      }
      event.eventCode = trimmedCode;
    }

    if (req.body.name !== undefined) event.name = req.body.name.trim();
    if (req.body.venue !== undefined) event.venue = req.body.venue.trim();
    if (req.body.category !== undefined) {
      event.category = req.body.category.trim().toLowerCase();
    }
    if (req.body.dateTime !== undefined) {
      event.dateTime = new Date(req.body.dateTime);
    }
    if (req.body.ticketPrice !== undefined) {
      event.ticketPrice = req.body.ticketPrice;
    }
    if (req.body.seatsAvailable !== undefined) {
      event.seatsAvailable = req.body.seatsAvailable;
    }

    await event.save();
    return res.status(200).json({ event: event.toDTO() });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Event code already exists' });
    }
    return next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid event ID' });
    }

    const deleted = await Event.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Event not found' });
    }

    return res.status(200).json({ message: 'Event deleted successfully' });
  } catch (err) {
    return next(err);
  }
}

async function addSeats(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid event ID' });
    }

    const { seats } = req.body || {};
    if (!isPositiveWholeNumber(seats)) {
      return res
        .status(400)
        .json({ error: 'Seats must be a whole number of at least 1' });
    }

    const updated = await Event.findByIdAndUpdate(
      id,
      { $inc: { seatsAvailable: seats } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Event not found' });
    }

    return res.status(200).json({ event: updated.toDTO() });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};
