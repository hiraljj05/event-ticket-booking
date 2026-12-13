"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("../src/lib/prisma");
async function main() {
    const email = process.env.ADMIN_EMAIL ?? 'admin@example.com';
    const password = process.env.ADMIN_PASSWORD ?? 'Admin12345';
    await prisma_1.prisma.user.upsert({
        where: { email },
        update: { role: 'admin' },
        create: { name: 'Admin', email, passwordHash: await bcryptjs_1.default.hash(password, 10), role: 'admin' },
    });
    console.log(`Admin ready: ${email}`);
}
main().finally(() => prisma_1.prisma.$disconnect());
//# sourceMappingURL=seed.js.map