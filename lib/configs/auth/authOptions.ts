import { randomBytes } from "node:crypto";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import User from "@/models/User";
import dbConnect from "@/lib/dbConnect";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;

        await dbConnect();
        const user = await User.findOne({ email: credentials.email }).select("+password");
        if (!user?.password || !(await bcrypt.compare(credentials.password, user.password))) {
          return null;
        }

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.fullname,
          image: user.profile_image,
          username: user.username,
        };
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      if (
        !user.email ||
        !profile ||
        !("email_verified" in profile) ||
        profile.email_verified !== true
      ) {
        return false;
      }

      await dbConnect();
      let accountUser = await User.findOne({ email: user.email });
      if (!accountUser) {
        const emailName = user.email.split("@")[0];
        const baseUsername = emailName.toLowerCase().replace(/[^a-z0-9]/g, "") || "creator";
        const existingUsername = await User.exists({ username: baseUsername });
        const username = existingUsername
          ? `${baseUsername}${randomBytes(4).toString("hex")}`
          : baseUsername;
        const name = user.name?.trim() || emailName;
        accountUser = await User.findOneAndUpdate(
          { email: user.email },
          {
            $setOnInsert: {
              username,
              fullname: name,
              display_name: name.split(/\s+/)[0],
              profile_image: user.image ?? "",
            },
          },
          { new: true, upsert: true, runValidators: true }
        );
      }

      user.id = accountUser._id.toString();
      user.username = accountUser.username;
      user.image = accountUser.profile_image;
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.picture = user.image;
      }
      delete token.accessToken;
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.username = token.username;
      session.user.image = typeof token.image === "string" ? token.image : token.picture;
      return session;
    },
  },
  pages: { signIn: "/signin" },
};
