const mongoose = require("mongoose");
require("dotenv").config();
const { faker } = require("@faker-js/faker/locale/vi");
const User = require("../models/User");
const Channel = require("../models/Channel");
const Follow = require("../models/Follow");
const Post = require("../models/Post");

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Kết nối MongoDB thành công!");
  } catch (error) {
    console.error("Lỗi kết nối MongoDB:", error.message);
    process.exit(1);
  }
}

async function generateUsersAndChannels(usersCount = 10, channelsCount = 10) {
  await connectDB();
  console.log(`Bắt đầu tạo ${usersCount} user và ${channelsCount} kênh...`);
  const startTime = Date.now();

  const roles = ["user", "user", "user", "user", "moderator", "admin"];
  const categories = ["gaming", "irl", "music", "creative", "esports", "other"];
  const createdUsers = [];
  const createdChannels = [];

  try {
    for (let i = 0; i < usersCount; i++) {
      const ts = Date.now() + i;
      const uname = `user_${ts.toString().slice(-6)}${i}`;
      const userData = {
        username: uname,
        email: `${uname}@example.com`,
        password: "password123",
        displayName: faker.person.fullName(),
        bio: faker.lorem.paragraph(1),
        avatar: `https://i.pravatar.cc/300?u=${encodeURIComponent(uname)}`,
        isStreamer: true,
        isVerified: Math.random() > 0.8,
        role: roles[Math.floor(Math.random() * roles.length)],
        streamKey: `sk_${ts}_${i}`,
      };
      try {
        const newUser = await User.createUser(userData);
        createdUsers.push(newUser);
        console.log(`Đã tạo user ${i + 1}/${usersCount}: ${uname}`);
      } catch (error) {
        console.error(
          `Lỗi khi tạo user ${i + 1}/${usersCount}:`,
          error.message
        );
      }
    }

    for (let i = 0; i < channelsCount; i++) {
      const owner = createdUsers[i % createdUsers.length];
      const ts = Date.now() + i;
      const curl = `ch_${owner.username}_${ts
        .toString()
        .slice(-6)}`.toLowerCase();
      const channelData = {
        owner: owner._id,
        name: `Kênh ${owner.username}`,
        description: faker.lorem.sentence(),
        banner: "default-banner.png",
        category: categories[Math.floor(Math.random() * categories.length)],
        tags: ["demo", owner.username.slice(0, 8)],
        customURL: curl,
      };
      try {
        const newChannel = await Channel.createChannel(channelData);
        createdChannels.push(newChannel);
        console.log(
          `Đã tạo kênh ${i + 1}/${channelsCount}: ${newChannel.name} (${
            newChannel.customURL
          })`
        );
      } catch (error) {
        console.error(
          `Lỗi khi tạo kênh ${i + 1}/${channelsCount}:`,
          error.message
        );
      }
    }

    const endTime = Date.now();
    console.log(
      `\nHoàn thành! Đã tạo ${createdUsers.length}/${usersCount} user và ${createdChannels.length}/${channelsCount} kênh`
    );
    console.log(`Thời gian thực hiện: ${(endTime - startTime) / 1000} giây`);
  } catch (error) {
    console.error("Lỗi trong quá trình tạo dữ liệu:", error);
  } finally {
    await mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
}
async function main() {
  const args = process.argv.slice(2);
  if (args.some((a) => a === "--count")) {
    await connectDB();
    try {
      const total = await User.countDocuments();
      console.log(`Tổng số user hiện có: ${total}`);
    } catch (e) {
      console.error("Lỗi khi đếm user:", e.message);
    } finally {
      await mongoose.connection.close();
      console.log("Đã đóng kết nối MongoDB");
    }
    return;
  }

  const ensureArg = args.find((a) => a.startsWith("--ensure="));
  if (ensureArg) {
    const target = parseInt(ensureArg.split("=")[1], 10);
    if (!Number.isNaN(target) && target > 0) {
      await connectDB();
      try {
        const current = await User.countDocuments();
        const need = Math.max(0, target - current);
        console.log(
          `Hiện có ${current} user, cần thêm ${need} để đạt ${target}`
        );
        await mongoose.connection.close();
        if (need > 0) {
          await generateUsersAndChannels(need, 0);
        }
      } catch (e) {
        console.error("Lỗi khi đảm bảo số lượng user:", e.message);
        await mongoose.connection.close();
        console.log("Đã đóng kết nối MongoDB");
      }
      return;
    }
  }

  const addChannelsArg = args.find((a) => a.startsWith("--add-channels="));
  if (addChannelsArg) {
    const cnt = parseInt(addChannelsArg.split("=")[1], 10);
    let minF = 30;
    let maxF = 50;
    const followersArg = args.find((a) => a.startsWith("--followers="));
    if (followersArg) {
      const val = followersArg.split("=")[1];
      if (val && val.includes("-")) {
        const [a, b] = val.split("-");
        const mi = parseInt(a, 10);
        const ma = parseInt(b, 10);
        if (!Number.isNaN(mi) && !Number.isNaN(ma) && mi > 0 && ma >= mi) {
          minF = mi;
          maxF = ma;
        }
      } else {
        const single = parseInt(val, 10);
        if (!Number.isNaN(single) && single > 0) {
          minF = single;
          maxF = single;
        }
      }
    }
    await seedChannelsWithFollowers(cnt || 20, minF, maxF);
    return;
  }

  const addFollowersUserArg = args.find((a) =>
    a.startsWith("--add-followers-user=")
  );
  if (addFollowersUserArg) {
    const uid = addFollowersUserArg.split("=")[1];
    const cntArg = args.find((a) => a.startsWith("--count="));
    const cnt = cntArg ? parseInt(cntArg.split("=")[1], 10) : 50;
    await addFollowersForUser(uid, cnt);
    return;
  }

  const seedPostsFlag = args.some((a) => a === "--seed-posts");
  if (seedPostsFlag) {
    const ppcArg = args.find((a) => a.startsWith("--posts-per-channel="));
    const likesArg = args.find((a) => a.startsWith("--likes="));
    const commentsArg = args.find((a) => a.startsWith("--comments="));
    const ppc = ppcArg ? parseInt(ppcArg.split("=")[1], 10) : 2;
    const likesBase = likesArg ? parseInt(likesArg.split("=")[1], 10) : 10;
    const commentsBase = commentsArg
      ? parseInt(commentsArg.split("=")[1], 10)
      : 5;
    await seedPostsForSeedChannels(ppc, likesBase, commentsBase);
    return;
  }

  const followSeedArg = args.find((a) =>
    a.startsWith("--follow-channels-user=")
  );
  if (followSeedArg) {
    const uid = followSeedArg.split("=")[1];
    const cntArg = args.find((a) => a.startsWith("--count="));
    const cnt = cntArg ? parseInt(cntArg.split("=")[1], 10) : 10;
    await followSeedChannelsForUser(uid, cnt);
    return;
  }

  generateUsersAndChannels(100, 0);
}

main();

async function seedChannelsWithFollowers(
  channelCount = 20,
  minFollowers = 30,
  maxFollowers = 50
) {
  await connectDB();
  console.log(
    `Bắt đầu tạo ${channelCount} kênh, mỗi kênh có ${minFollowers}-${maxFollowers} follower`
  );
  const start = Date.now();
  try {
    const existing = await Channel.find().select("owner").lean();
    const existingOwnerIds = new Set(existing.map((c) => String(c.owner)));
    const candidates = await User.find({
      _id: { $nin: Array.from(existingOwnerIds) },
    })
      .select("_id username displayName")
      .lean();
    if (!candidates.length) {
      console.log("Không có user nào phù hợp để tạo kênh");
      return;
    }
    const shuffled = candidates.sort(() => Math.random() - 0.5);
    const take = Math.min(channelCount, shuffled.length);
    let created = 0;
    for (let i = 0; i < take; i++) {
      const owner = shuffled[i];
      const ts = Date.now() + i;
      const curl = `ch_${owner.username}_${ts
        .toString()
        .slice(-6)}`.toLowerCase();
      const data = {
        owner: owner._id,
        name: `Kênh ${owner.username}`,
        description: faker.lorem.sentence(),
        banner: "default-banner.png",
        category: ["gaming", "irl", "music", "creative", "esports", "other"][
          Math.floor(Math.random() * 6)
        ],
        tags: ["seed", owner.username.slice(0, 8)],
        customURL: curl,
      };
      try {
        const ch = await Channel.createChannel(data);
        created++;
        const allUsers = await User.find({ _id: { $ne: owner._id } })
          .select("_id")
          .lean();
        const userIds = allUsers.map((u) => String(u._id));
        const fcount =
          minFollowers +
          Math.floor(Math.random() * (maxFollowers - minFollowers + 1));
        const picked = new Set();
        let ok = 0;
        for (let j = 0; j < fcount && picked.size < userIds.length; j++) {
          const idx = Math.floor(Math.random() * userIds.length);
          const fid = userIds[idx];
          if (picked.has(fid)) {
            j--;
            continue;
          }
          picked.add(fid);
          try {
            await Follow.createFollow({
              follower: fid,
              following: ch._id,
              notifications: true,
            });
            ok++;
          } catch (e) {}
        }
        console.log(
          `Đã tạo kênh ${created}/${take}: ${ch.name} (${ch.customURL}) với ${ok} follower`
        );
      } catch (e) {
        console.error(`Lỗi tạo kênh cho ${owner.username}: ${e.message}`);
      }
    }
    const end = Date.now();
    console.log(`Hoàn thành! Đã tạo ${created}/${take} kênh`);
    console.log(`Thời gian thực hiện: ${(end - start) / 1000} giây`);
  } catch (err) {
    console.error("Lỗi khi tạo kênh và follower:", err.message);
  } finally {
    await mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
}

async function ensureChannelForUser(userId) {
  const existing = await Channel.findByOwner(userId);
  if (existing) return existing;
  const user = await User.findById(userId).lean();
  if (!user) throw new Error("User không tồn tại");
  const ts = Date.now();
  const curl = `ch_${user.username}_${ts.toString().slice(-6)}`.toLowerCase();
  const data = {
    owner: userId,
    name: `Kênh ${user.username}`,
    description: faker.lorem.sentence(),
    banner: "default-banner.png",
    category: ["gaming", "irl", "music", "creative", "esports", "other"][
      Math.floor(Math.random() * 6)
    ],
    tags: ["seed", user.username?.slice(0, 8) || "user"],
    customURL: curl,
  };
  return Channel.createChannel(data);
}

async function addFollowersForUser(userId, count = 50) {
  await connectDB();
  console.log(`Thêm ${count} follower cho user ${userId}`);
  try {
    const ch = await ensureChannelForUser(userId);
    const exclude = String(userId);
    const pool = await User.find({ _id: { $ne: exclude } })
      .select("_id")
      .lean();
    const ids = pool.map((u) => String(u._id));
    let ok = 0;
    const picked = new Set();
    for (let i = 0; i < count && picked.size < ids.length; i++) {
      const idx = Math.floor(Math.random() * ids.length);
      const fid = ids[idx];
      if (picked.has(fid)) {
        i--;
        continue;
      }
      picked.add(fid);
      try {
        await Follow.createFollow({
          follower: fid,
          following: ch._id,
          notifications: true,
        });
        ok++;
      } catch (e) {}
    }
    console.log(
      `Kênh ${ch.customURL || ch._id} đã thêm ${ok}/${count} follower`
    );
  } catch (err) {
    console.error("Lỗi khi thêm follower:", err.message);
  } finally {
    await mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
}

async function seedPostsForSeedChannels(
  postsPerChannel = 2,
  likesBase = 10,
  commentsBase = 5
) {
  await connectDB();
  console.log(
    `Tạo bài viết cho kênh có tag seed: ${postsPerChannel} bài/kênh, ~${likesBase} like, ${commentsBase} bình luận`
  );
  try {
    const channels = await Channel.find({ tags: "seed" })
      .select("_id owner name customURL")
      .lean();
    const users = await User.find().select("_id").lean();
    const allIds = users.map((u) => String(u._id));
    let totalPosts = 0;
    for (const ch of channels) {
      const author = String(ch.owner);
      const pool = allIds.filter((id) => id !== author);
      let created = 0;
      for (let i = 0; i < postsPerChannel; i++) {
        const withImage = Math.random() > 0.5;
        const attachments = withImage
          ? [
              `https://picsum.photos/seed/${encodeURIComponent(
                ch.customURL || String(ch._id)
              )}_${Date.now() + i}/800/600`,
            ]
          : [];
        const type = attachments.length ? "image" : "text";
        const delta = Math.floor(Math.random() * 5) - 2;
        const likeCount = Math.min(Math.max(0, likesBase + delta), pool.length);
        const likeSet = new Set();
        while (likeSet.size < likeCount && likeSet.size < pool.length) {
          const fid = pool[Math.floor(Math.random() * pool.length)];
          likeSet.add(fid);
        }
        const likedBy = Array.from(likeSet);
        const comments = [];
        for (let c = 0; c < commentsBase; c++) {
          const fid = pool[Math.floor(Math.random() * pool.length)];
          comments.push({ user: fid, text: faker.lorem.sentence() });
        }
        const data = {
          channel: ch._id,
          author,
          type,
          text: faker.lorem.paragraph(),
          attachments,
          visibility: "public",
          likedBy,
          likes: likedBy.length,
          comments,
          commentsCount: comments.length,
        };
        try {
          await Post.createPost(data);
          created++;
          totalPosts++;
        } catch (e) {}
      }
      console.log(
        `Kênh ${
          ch.customURL || String(ch._id)
        } đã tạo ${created}/${postsPerChannel} bài`
      );
    }
    console.log(`Tổng số bài viết đã tạo: ${totalPosts}`);
  } catch (err) {
    console.error("Lỗi khi tạo bài viết:", err.message);
  } finally {
    await mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
}

async function followSeedChannelsForUser(userId, count = 10) {
  await connectDB();
  console.log(`Cho user ${userId} theo dõi ${count} kênh seed`);
  try {
    const channels = await Channel.find({ tags: "seed" })
      .select("_id owner customURL")
      .lean();
    const filtered = channels.filter((c) => String(c.owner) !== String(userId));
    const shuffled = filtered.sort(() => Math.random() - 0.5);
    const take = Math.min(count, shuffled.length);
    let ok = 0;
    for (let i = 0; i < take; i++) {
      const ch = shuffled[i];
      try {
        await Follow.createFollow({
          follower: userId,
          following: ch._id,
          notifications: true,
        });
        ok++;
      } catch (e) {}
    }
    console.log(`Đã follow ${ok}/${take} kênh`);
  } catch (err) {
    console.error("Lỗi khi follow kênh:", err.message);
  } finally {
    await mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
}
