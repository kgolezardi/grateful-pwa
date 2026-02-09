# Grateful

**Grateful** is a shared daily journal that can be used by individuals or couples. It helps build a habit of gratitude by sharing three small wins, moments, or appreciations every day.

Built as a mobile-first Progressive Web App (PWA), it focuses on simplicity, connection, and removing friction from the journaling process.

## Tech Stack

* **Platform:** Progressive Web App (PWA)
* **Framework:** Next.js 16 (App Router)
* **Libraries:** React 19, Tailwind CSS 4
* **Backend & Database:** Supabase (PostgreSQL + Auth + Storage)

## Core Idea

Every day, users will be asked to answer a prompt: "What are three things about today you're grateful for?" They can navigate back and forth between dates to view past entries. They have the option of using the app as an individual or as part of a couple, in which case, they will need to get matched with their partner and the partners can see each other's responses.

## User Journey In End State

* **Authentication:** Secure, passwordless login using Email and One-Time Passwords (OTP).
* **Onboarding:** Simple profile setup where users enter their display name, upload a profile picture (optional), and chose whether they want to keep using the app as an individual (at least for now), or add their partner. They can always add their partner later in their journey.
* **Matching System:** In case they want to match with a partner, there will be a two-way "handshake" structure. To establish a connection, both the user and the partner should enter each other's email addresses independently. For convinience, we show the connection request to the partner so they can just accept it wihout having to manually entering the address, but both options are available. The user can still continue to use the app as an individual while they are waiting for the connection to their partner. They should be able to withdraw their request, and also remove the connection after establishment.
* **Visibility:** Naturally, the user will be able to see their entries writtern by themself. There are two options for how the partner can see the user's entries: (1) only see the entries that are written while the user and the partner have been in a relationship (i.e. having an established connection in our app), or (2) see all the entries from the user. This is a choice that user can make—-both when trying to establish/accept the connection request, and also later as a setting. The deafult is seeing everything (the second option above).
* **The Journal:** Every day, users will be asked to answer a prompt: "What are three things about today you're grateful for?". Although we ask for three, they are able to answer with any number of items. They can navigate back and forth between dates to view past entries-for themself or their partner (based on the visibility rule above).
* **Account management**: Users can update their profile (name/photo) or remove a partner connection at any time.

## Design

This is going to be PWA that will be mostly used on iPhones. So it should have a clean, modern design with delightful animations, especially after major milestones.

More specifically for the journal itself: since we are asking for three items, we provide the user with three inputs to write down their items, but as mentioned above, they don't have to necessarily fill all three. More importantly, we should provide them with more inputs as they begin to use all the existing ones, so that they are able to add more than three items.

They can view their partner's answer for the day, even without answering their own.

Preferably, use a carousel to navigate back and forth between the dates.

## Ideas For Future Development

We don't want to add these for the this version of the app, but we will eventually have:

* Some sort of gamification e.g. streaks
* Push notification i.e. reminders
* Some sort of monthly recap with AI
* Reactions on partner entries-to make it more “delightful”
