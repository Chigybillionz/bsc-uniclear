import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Populating 5 additional student users (student3 - student7)...");

  const unn = await db.university.findFirstOrThrow({ where: { slug: "unn" } });
  const faculty = await db.faculty.findFirstOrThrow({
    where: { universityId: unn.id, name: "Faculty of Physical Sciences" },
  });
  const firstStage = await db.clearanceStage.findFirstOrThrow({
    where: { universityId: unn.id },
    orderBy: { orderIndex: "asc" },
  });
  const campaign = await db.clearanceCampaign.findFirstOrThrow({
    where: { universityId: unn.id, name: "Faculty Clearance" },
  });
  const session = await db.academicSession.findFirstOrThrow({
    where: { universityId: unn.id, name: "2026/2027" },
  });

  const studentsData = [
    {
      email: "student3@unn.edu.ng",
      firstName: "Chinedu",
      lastName: "Eze",
      jambRegNo: "2024103345AB",
      phone: "08031234003",
      departmentName: "Computer Science",
    },
    {
      email: "student4@unn.edu.ng",
      firstName: "Amaka",
      lastName: "Okonkwo",
      jambRegNo: "2024104456CD",
      phone: "08031234004",
      departmentName: "Mathematics",
    },
    {
      email: "student5@unn.edu.ng",
      firstName: "Somtochukwu",
      lastName: "Obi",
      jambRegNo: "2024105567EF",
      phone: "08031234005",
      departmentName: "Statistics",
    },
    {
      email: "student6@unn.edu.ng",
      firstName: "Ifeanyi",
      lastName: "Adeleke",
      jambRegNo: "2024106678GH",
      phone: "08031234006",
      departmentName: "Pure and Industrial Chemistry",
    },
    {
      email: "student7@unn.edu.ng",
      firstName: "Kenechukwu",
      lastName: "Okafor",
      jambRegNo: "2024107789JK",
      phone: "08031234007",
      departmentName: "Physics and Astronomy",
    },
  ];

  const defaultPassword = "Admin@1234";
  const passwordHash = await bcrypt.hash(defaultPassword, 12);

  for (const item of studentsData) {
    const dept = await db.department.findFirstOrThrow({
      where: { facultyId: faculty.id, name: item.departmentName },
    });

    const user = await db.user.upsert({
      where: { email: item.email },
      update: {
        role: "STUDENT",
        isActive: true,
        universityId: unn.id,
      },
      create: {
        email: item.email,
        role: "STUDENT",
        universityId: unn.id,
        passwordHash,
        passwordSetAt: new Date(),
        isActive: true,
      },
    });

    const student = await db.student.upsert({
      where: { userId: user.id },
      update: {
        firstName: item.firstName,
        lastName: item.lastName,
        jambRegNo: item.jambRegNo,
        phone: item.phone,
        facultyId: faculty.id,
        departmentId: dept.id,
        level: "100",
      },
      create: {
        universityId: unn.id,
        userId: user.id,
        firstName: item.firstName,
        lastName: item.lastName,
        jambRegNo: item.jambRegNo,
        phone: item.phone,
        facultyId: faculty.id,
        departmentId: dept.id,
        level: "100",
      },
    });

    // Check or create clearance request
    const existingClearance = await db.clearanceRequest.findFirst({
      where: {
        studentId: student.id,
        campaignId: campaign.id,
        sessionId: session.id,
      },
    });

    if (!existingClearance) {
      await db.clearanceRequest.create({
        data: {
          studentId: student.id,
          universityId: unn.id,
          campaignId: campaign.id,
          sessionId: session.id,
          status: "IN_PROGRESS",
          stageStatus: "PENDING",
          currentStageId: firstStage.id,
        },
      });
    }

    console.log(`✅ Created student: ${item.email} (${item.firstName} ${item.lastName}) - Dept: ${item.departmentName}`);
  }

  console.log("\n🎉 All 5 students successfully populated!");
}

main()
  .catch((err) => {
    console.error("❌ Error seeding students:", err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
