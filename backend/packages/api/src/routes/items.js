import express from "express";
import Auction from "../models/Auction.js";
import mongoose from "mongoose";

const router = express.Router();

router.get("/search", async (req, res) => {
  try {
    const { q, min, max, rmin, rmax, sort, limit = 20 } = req.query;
    const filters = {};
    if (min || max) {
      filters.start_price = {};
      if (min) filters.start_price.$gte = Number(min);
      if (max) filters.start_price.$lte = Number(max);
    }
    if (rmin || rmax) {
      filters.reserve_price = {};
      if (rmin) filters.reserve_price.$gte = Number(rmin);
      if (rmax) filters.reserve_price.$lte = Number(rmax);
    }

    if (q && q.trim()) {
      const results = await Auction.find(
        { $text: { $search: q }, ...filters },
        { score: { $meta: "textScore" } }
      )
        .sort({ score: { $meta: "textScore" } })
        .limit(Number(limit))
        .lean();

      return res.json({ count: results.length, results });
    }

    let sortSpec = { start_price: 1 };
    if (sort === "price_desc") sortSpec = { start_price: -1 };
    const results = await Auction.find(filters)
      .sort(sortSpec)
      .limit(Number(limit))
      .lean();
    res.json({ count: results.length, results });
  } catch (err) {
    console.error("[/search] error", err);
    res.status(500).json({ error: "Search failed" });
  }
});

router.get("/:id/similar", async (req, res) => {
  try {
    const { id } = req.params;
    const priceBand = req.query.priceBand ? Number(req.query.priceBand) : 0.2;
    const limit = req.query.limit ? Number(req.query.limit) : 10;

    if (!mongoose.isValidObjectId(id))
      return res.status(400).json({ error: "Invalid id" });

    const target = await Auction.findById(id).lean();
    if (!target) return res.status(404).json({ error: "Item not found" });

    const minPrice = Math.max(0, target.start_price * (1 - priceBand));
    const maxPrice = target.start_price * (1 + priceBand);
    const textQuery = (target.title + " " + target.description)
      .replace(/\s+/g, " ")
      .trim();

    const pipeline = [
      {
        $match: {
          _id: { $ne: target._id },
          start_price: { $gte: minPrice, $lte: maxPrice },
          ...(textQuery ? { $text: { $search: textQuery } } : {}),
        },
      },
      {
        $addFields: {
          textScore: textQuery ? { $meta: "textScore" } : 0,
          priceDistance: {
            $abs: { $subtract: ["$start_price", target.start_price] },
          },
        },
      },
      {
        $sort: textQuery
          ? { textScore: -1, priceDistance: 1, _id: 1 }
          : { priceDistance: 1, _id: 1 },
      },
      { $limit: limit },
      {
        $project: {
          title: 1,
          description: 1,
          start_price: 1,
          reserve_price: 1,
          textScore: 1,
          priceDistance: 1,
        },
      },
    ];

    const results = await Auction.aggregate(pipeline);
    res.json({
      target: {
        _id: target._id,
        title: target.title,
        start_price: target.start_price,
      },
      count: results.length,
      results,
    });
  } catch (err) {
    console.error("[/similar] error", err);
    res.status(500).json({ error: "Similar items lookup failed" });
  }
});

export default router;
