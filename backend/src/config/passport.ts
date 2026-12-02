import passport from "passport";
import { Strategy as JwtStrategy, ExtractJwt, type StrategyOptions } from "passport-jwt";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { User } from "../models/User.js";
import { env, getBackendUrl } from "./env.js";

const jwtOptions: StrategyOptions = {
  jwtFromRequest: ExtractJwt.fromExtractors([
    (req) => req?.cookies?.token ?? null,
    (req) => {
      const auth = req?.headers?.authorization;
      if (auth?.startsWith("Bearer ")) return auth.slice(7);
      return null;
    },
  ]),
  secretOrKey: env.jwtSecret,
};

passport.use(
  new JwtStrategy(jwtOptions, async (payload, done) => {
    try {
      const user = await User.findById(payload.sub);
      if (!user) return done(null, false);
      if (user.isBlocked) return done(null, false);
      return done(null, user);
    } catch (err) {
      return done(err, false);
    }
  })
);

if (env.googleClientId && env.googleClientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.googleClientId,
        clientSecret: env.googleClientSecret,
        callbackURL: `${getBackendUrl()}/api/auth/google/callback`,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          let user = await User.findOne({ googleId: profile.id });
          if (user) {
            if (user.isBlocked) return done(null, false);
            return done(null, user);
          }
          user = await User.findOne({ email: profile.emails?.[0]?.value });
          if (user) {
            if (user.isBlocked) return done(null, false);
            user.googleId = profile.id;
            if (profile.photos?.[0]?.value) user.avatar = profile.photos[0].value;
            await user.save();
            return done(null, user);
          }
          const newUser = await User.create({
            email: profile.emails?.[0]?.value ?? "",
            name: profile.displayName ?? "User",
            avatar: profile.photos?.[0]?.value,
            googleId: profile.id,
          });
          return done(null, newUser);
        } catch (err) {
          return done(err as Error, undefined);
        }
      }
    )
  );
}

passport.serializeUser((user, done) => done(null, (user as { _id: unknown })._id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});
