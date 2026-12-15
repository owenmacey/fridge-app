# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: people reviewing the project as a portfolio piece (recruiters, hiring reviewers), who look at it briefly and judge craft and polish.

Secondary, and the real-use scene: the owner and their household, standing at the fridge or unpacking groceries with a phone in hand, checking what needs using up and adding what they just bought. If the household likes it, it may grow into a full public app, so the design should not paint itself into a "demo only" corner.

## Product Purpose

A personal fridge inventory that tells you what is about to go off, so food gets eaten instead of thrown away. Success means a glance at the home screen answers "what do I need to use up soon?" without any digging.

## Positioning

Cutting food waste is the promise. Every item is ranked by how soon it expires (expired / use soon within 3 days / fresh / no date). Adding food is low-effort because a blank expiry date is estimated from the item's name using a built-in shelf-life table, so the list stays useful even when people do not type dates.

## Operating Context

Used mostly on a phone in the kitchen: quick checks before cooking, quick adds after shopping. Short sessions, one hand, often mid-task.

## Capabilities and Constraints

- Next.js 16 (App Router, Partial Prerendering), Tailwind CSS v4, Supabase auth and Postgres.
- Sign-in required; each user sees only their own items.
- Items: name, category (fixed list), quantity, unit, expiry date (or estimated), status; add, edit, mark used, delete.
- Expiry status and labels ("Expires in 2 days", "Expired 1 day ago") computed in the America/Toronto time zone.
- Name and unit autocomplete from a built-in list; category auto-filled from the name.
- Planned, not built: a receipt reader that reuses the shelf-life estimates, and recipe ideas from what is in the fridge. Design should leave room for them without showing them yet.
- Terminology: "expired", "use soon", "fresh", "estimated" (for an expiry date the app guessed).

## Brand Commitments

Name: **FIFO** ("first in, first out", the kitchen rule of using the oldest food first). Always paired with a plain descriptor where people discover it, e.g. "FIFO — fridge & expiry tracker" in page titles and listings, because "FIFO" alone is a common term (accounting, computing, fly-in fly-out work) and would not rank by itself. Trademark is unverified; revisit before any public launch.

## Evidence on Hand

No real users, testimonials, metrics or press yet. Do not fabricate any.

## Product Principles

1. What is about to expire comes first; everything else is secondary.
2. Adding food should take seconds, and the app fills in what it can.
3. Built to be used one-handed on a phone in the kitchen.
4. Portfolio-grade craft, without becoming a demo that only looks good in screenshots.
5. Leave room to grow into receipts, recipes and a public app.
