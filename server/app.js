import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./db.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// 测试数据库连接
app.get("/api/test", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS success");
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "数据库连接失败",
      error: error.message,
    });
  }
});

// 提交来访申请
app.post("/api/visitor-applications", async (req, res) => {
  const data = req.body;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      invitedCompany,
      visitorCount,
      mobile,
      email,
      arrivalTime,
      departureTime,

      roomCount,
      checkInDate,
      checkOutDate,
      stayDays,

      transportMethod,
      pickupRequired,

      flightNo,
      arrivalAirport,
      flightArrivalTime,

      trainNo,
      arrivalStation,
      trainArrivalTime,

      licensePlateNo,
      vehicleCount,

      pickupPassengerCount,
      pickupNotes,

      factoryTourTime,
      remarks,

      visitors,
    } = data;

    if (
      !invitedCompany ||
      !visitorCount ||
      !mobile ||
      !arrivalTime ||
      !departureTime ||
      !transportMethod ||
      !factoryTourTime
    ) {
      return res.status(400).json({
        message: "必填字段缺失 / Required fields are missing",
      });
    }

    if (!Array.isArray(visitors) || visitors.length === 0) {
      return res.status(400).json({
        message: "应邀人员信息不能为空 / Visitor information is required",
      });
    }

    const [result] = await connection.execute(
      `
      INSERT INTO visitor_applications (
        invited_company,
        visitor_count,
        mobile,
        email,
        arrival_time,
        departure_time,
        room_count,
        check_in_date,
        check_out_date,
        stay_days,
        transport_method,
        pickup_required,
        flight_no,
        arrival_airport,
        flight_arrival_time,
        train_no,
        arrival_station,
        train_arrival_time,
        license_plate_no,
        vehicle_count,
        pickup_passenger_count,
        pickup_notes,
        factory_tour_time,
        remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        invitedCompany,
        Number(visitorCount),
        mobile,
        email || null,
        arrivalTime,
        departureTime,

        Number(roomCount || 0),
        checkInDate || null,
        checkOutDate || null,
        Number(stayDays || 0),

        transportMethod,
        pickupRequired ? 1 : 0,

        flightNo || null,
        arrivalAirport || null,
        flightArrivalTime || null,

        trainNo || null,
        arrivalStation || null,
        trainArrivalTime || null,

        licensePlateNo || null,
        vehicleCount ? Number(vehicleCount) : null,

        pickupPassengerCount ? Number(pickupPassengerCount) : null,
        pickupNotes || null,

        factoryTourTime,
        remarks || null,
      ]
    );

    const applicationId = result.insertId;

    for (const visitor of visitors) {
      await connection.execute(
        `
        INSERT INTO visitor_people (
          application_id,
          visitor_name,
          job_title
        ) VALUES (?, ?, ?)
        `,
        [
          applicationId,
          visitor.name,
          visitor.jobTitle,
        ]
      );
    }

    await connection.commit();

    res.json({
      message: "来访申请提交成功 / Visitor application submitted successfully",
      applicationId,
    });
  } catch (error) {
    await connection.rollback();

    console.error(error);

    res.status(500).json({
      message: "提交失败 / Submission failed",
      error: error.message,
    });
  } finally {
    connection.release();
  }
});

app.listen(process.env.PORT || 3001, () => {
  console.log(`Server running on http://localhost:${process.env.PORT || 3001}`);
});