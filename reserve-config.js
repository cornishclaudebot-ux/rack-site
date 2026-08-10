/* RACK RESERVE runtime config.
   Empty = the slot picker stays in request-by-email mode (live today).
   Fill both values after creating the Supabase project (see
   research/OWN-RESERVATION-PLATFORM.md, one step) and bookings become
   instant and double-booking-proof. The anon key is designed to be
   public: it can only call the two whitelisted functions. */
window.RESERVE = {
  url: "",      // e.g. "https://abcdefgh.supabase.co"
  anonKey: ""
};
