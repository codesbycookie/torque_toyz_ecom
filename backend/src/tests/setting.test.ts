import { describe, it, beforeAll, afterAll, expect } from "vitest";
import { bootstrap } from "../app.ts";
import { tester } from "@core/constants/tester.constant.ts";
import User from "@db/models/user.model.ts";
import Setting from "@db/models/setting.model.ts";
import { generateToken } from "@lib/jwt.ts";

let token: string;
let createdAdminId: string | null = null;
let originalSettings: Record<string, any> = {};

const TEST_KEYS = [
  "free_delivery",
  "low_stock_threshold",
  "gst_percentage",
  "ecom_announcement_banner",
];

beforeAll(async () => {
  await bootstrap();
  originalSettings = await Setting.getMany(TEST_KEYS);
  let admin = await User.findOne({ role: "admin", deleted: false });
  if (!admin) {
    const suffix = Date.now();
    admin = await User.create({
      code: `U-SET-${suffix}`,
      name: "Settings Test Admin",
      username: `set_admin_${suffix}`,
      email: `set_admin_${suffix}@example.com`,
      phone: "9999999999",
      password: "Password@123",
      role: "admin",
      active: true,
    });
    createdAdminId = admin._id.toString();
  }
  token = generateToken({ _id: admin._id.toString(), role: admin.role, email: admin.email });
});

describe("Settings API Suite", () => {
  it("should update settings in bulk including empty string banner and free_delivery", async () => {
    const payload = {
      settings: [
        { key: "free_delivery", value: true },
        { key: "low_stock_threshold", value: 10 },
        { key: "gst_percentage", value: 18 },
        { key: "ecom_announcement_banner", value: "" }
      ]
    };

    const res = await tester
      .put("/api/v1/settings/bulk")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    console.log("STATUS:", res.status, "BODY:", JSON.stringify(res.body));
    expect(res.status).toBe(200);
  });

  afterAll(async () => {
    for (const key of TEST_KEYS) {
      if (key in originalSettings) {
        await Setting.set(key, originalSettings[key]);
      } else {
        await Setting.deleteOne({ key });
      }
    }
    if (createdAdminId) {
      await User.findByIdAndDelete(createdAdminId);
    }
  });
});
