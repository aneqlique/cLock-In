// The song, place and people a task or post can have.
const mongoose = require('mongoose');

// Only links to Apple's own servers, so a post can't make readers' phones load anything else
const appleUrl = (...hosts) => ({
  type: String,
  required: true,
  maxlength: 600,
  validate: {
    validator: (value) => {
      if (!URL.canParse(value)) return false;
      const { protocol, hostname } = new URL(value);
      return protocol === 'https:' && hosts.some((h) => hostname === h || hostname.endsWith(`.${h}`));
    },
    message: 'Pick a song from the search',
  },
});

const PREVIEW_SECONDS = 30;

// A song from Apple's iTunes search, with its 30-second preview
const songSchema = new mongoose.Schema({
  _id: false,
  title: { type: String, required: true, trim: true, maxlength: 300 },
  artist: { type: String, required: true, trim: true, maxlength: 300 },
  artwork: appleUrl('mzstatic.com'),
  preview: appleUrl('itunes.apple.com', 'mzstatic.com'),
  link: appleUrl('music.apple.com', 'itunes.apple.com'),
  // The part of the preview to play, in seconds
  start: { type: Number, default: 0, min: 0 },
  length: { type: Number, enum: [5, 10, 15, PREVIEW_SECONDS], default: PREVIEW_SECONDS },
});

// Just a name the author chose. Coordinates are never stored.
const placeField = { type: String, trim: true, maxlength: 80 };

// Friends who were there. Undefined until some are picked.
const peopleField = { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: undefined };

module.exports = { songSchema, placeField, peopleField, PREVIEW_SECONDS };
