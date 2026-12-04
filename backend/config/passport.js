import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import bcrypt from "bcrypt";
import { userAuth } from "./db.js";
import crypto from "node:crypto";

export default async function initializePassport(passport) {
    passport.use(
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                callbackURL: process.env.GOOGLE_CALLBACK_URL,
            },
            async (accessToken, refreshToken, profile, done) => {
                try {
                    const user = await userAuth.findOne({
                        where: { email: profile.emails[0].value },
                    });
                    if (user) return done(null, user);
                    const randomPassword = crypto.randomBytes(32).toString("hex");

                    const salt = await bcrypt.genSalt(10);
                    const hashedPassword = await bcrypt.hash(randomPassword, salt);

                    const newUser = await userAuth.create({
                        name: profile.displayName,
                        email: profile.emails[0].value,
                        password: hashedPassword,
                    });
                    return done(null, newUser);
                } catch (err) {
                    console.error(err);
                    return done(err, null);
                }
            }
        )
    );
}
