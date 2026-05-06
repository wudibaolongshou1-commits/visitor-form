import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
const API_URL = `${API_BASE_URL}/api/visitor-applications`;

const TRANSPORT_OPTIONS = [
  { zh: "高铁", en: "High-speed Rail" },
  { zh: "飞机", en: "Flight" },
  { zh: "自驾", en: "Self-driving" },
];

const VISIT_TIME_OPTIONS = ["14:30 - 15:30", "16:00 - 17:00"];

const initialForm = {
  invitedCompany: "",
  visitorCount: 1,
  mobile: "",
  email: "",
  arrivalTime: "",
  departureTime: "",
  roomCount: 0,
  checkInDate: "",
  checkOutDate: "",
  transportMethod: "高铁",
  pickupRequired: "否",
  flightNo: "",
  arrivalAirport: "",
  flightArrivalTime: "",
  trainNo: "",
  arrivalStation: "",
  trainArrivalTime: "",
  licensePlateNo: "",
  vehicleCount: "",
  pickupPassengerCount: "",
  pickupNotes: "",
  factoryTourTime: "14:30 - 15:30",
  remarks: "",
};

function createEmptyVisitor() {
  return {
    name: "",
    jobTitle: "",
  };
}

export function getTransportFields(transport) {
  if (transport === "飞机") return ["航班号 / Flight No.", "到达机场 / Arrival Airport", "到达时间 / Arrival Time"];
  if (transport === "高铁") return ["车次 / Train No.", "到达站 / Arrival Station", "到达时间 / Arrival Time"];
  if (transport === "自驾") return ["车牌号 / License Plate No.", "车辆数量 / Number of Vehicles"];
  return [];
}

export function calculateStayDays(checkInDate, checkOutDate) {
  if (!checkInDate || !checkOutDate) return "";
  const checkIn = new Date(`${checkInDate}T00:00:00`);
  const checkOut = new Date(`${checkOutDate}T00:00:00`);
  const diffDays = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

function toMysqlDateTime(value) {
  if (!value) return "";
  return value.replace("T", " ") + (value.length === 16 ? ":00" : "");
}

function runSelfTests() {
  console.assert(getTransportFields("飞机").some((item) => item.includes("Flight No.")), "飞机应显示航班号 / Flight No.");
  console.assert(getTransportFields("高铁").some((item) => item.includes("Train No.")), "高铁应显示车次 / Train No.");
  console.assert(getTransportFields("自驾").some((item) => item.includes("License Plate")), "自驾应显示车牌号 / License Plate No.");
  console.assert(getTransportFields("其他").length === 0, "未知交通方式不应显示额外字段");
  console.assert(calculateStayDays("2026-05-06", "2026-05-07") === 1, "住宿天数应为 1 晚");
  console.assert(calculateStayDays("2026-05-06", "2026-05-06") === 0, "退房日期等于入住日期时应为 0");
}

runSelfTests();

export default function VisitorAccessForm() {
  const [form, setForm] = useState(initialForm);
  const [visitors, setVisitors] = useState([createEmptyVisitor()]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const stayDays = useMemo(() => {
    return calculateStayDays(form.checkInDate, form.checkOutDate);
  }, [form.checkInDate, form.checkOutDate]);

  const inputBase = "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-[16px] outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-4 focus:ring-slate-100 sm:px-4 sm:text-sm";
  const labelBase = "mb-2 block text-sm font-medium leading-5 text-slate-700";
  const hintBase = "mt-1 text-xs leading-5 text-slate-400";

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function updateVisitorCount(value) {
    const count = Math.max(1, Math.min(Number(value) || 1, 30));

    setForm((current) => ({
      ...current,
      visitorCount: count,
    }));

    setVisitors((currentVisitors) => {
      const nextVisitors = [...currentVisitors];
      if (count > nextVisitors.length) {
        while (nextVisitors.length < count) {
          nextVisitors.push(createEmptyVisitor());
        }
      } else {
        nextVisitors.length = count;
      }
      return nextVisitors;
    });
  }

  function updateVisitor(index, field, value) {
    setVisitors((currentVisitors) => {
      const nextVisitors = [...currentVisitors];
      nextVisitors[index] = {
        ...nextVisitors[index],
        [field]: value,
      };
      return nextVisitors;
    });
  }

async function handleSubmit(event) {
  event.preventDefault();
  setMessage("");

    if (stayDays === 0 && form.checkInDate && form.checkOutDate) {
      setMessage("退房日期需晚于入住日期 / Check-out date must be later than check-in date.");
      return;
    }

    const payload = {
      invitedCompany: form.invitedCompany,
      visitorCount: Number(form.visitorCount),
      mobile: form.mobile,
      email: form.email,
      arrivalTime: toMysqlDateTime(form.arrivalTime),
      departureTime: toMysqlDateTime(form.departureTime),
      roomCount: Number(form.roomCount || 0),
      checkInDate: form.checkInDate || null,
      checkOutDate: form.checkOutDate || null,
      stayDays: Number(stayDays || 0),
      transportMethod: form.transportMethod,
      pickupRequired: form.pickupRequired === "是",
      flightNo: form.transportMethod === "飞机" ? form.flightNo : null,
      arrivalAirport: form.transportMethod === "飞机" ? form.arrivalAirport : null,
      flightArrivalTime: form.transportMethod === "飞机" ? toMysqlDateTime(form.flightArrivalTime) : null,
      trainNo: form.transportMethod === "高铁" ? form.trainNo : null,
      arrivalStation: form.transportMethod === "高铁" ? form.arrivalStation : null,
      trainArrivalTime: form.transportMethod === "高铁" ? toMysqlDateTime(form.trainArrivalTime) : null,
      licensePlateNo: form.transportMethod === "自驾" ? form.licensePlateNo : null,
      vehicleCount: form.transportMethod === "自驾" ? Number(form.vehicleCount || 0) : null,
      pickupPassengerCount: form.pickupRequired === "是" ? Number(form.pickupPassengerCount || 0) : null,
      pickupNotes: form.pickupRequired === "是" ? form.pickupNotes : null,
      factoryTourTime: form.factoryTourTime,
      remarks: form.remarks,
      visitors,
    };

    try {
      setSubmitting(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "提交失败 / Submission failed");
      }

      setMessage(`提交成功 / Submitted successfully. Application ID: ${result.applicationId}`);
    } catch (error) {
      setMessage(error.message || "提交失败，请检查后端服务是否已启动 / Submission failed. Please check the server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 px-3 py-4 text-slate-900 sm:px-4 sm:py-8">
      <div className="mx-auto w-full max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 sm:mb-6 sm:rounded-3xl"
        >
          <div className="bg-slate-900 px-5 py-6 text-white sm:px-8 sm:py-7">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="mb-2 text-sm text-slate-300">Visitor Registration</p>
                <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">来客访问登记 / Visitor Access Registration</h1>
              </div>
              <p className="max-w-md text-xs leading-5 text-slate-300 sm:text-sm sm:leading-6">
                请填写来访人员、行程交通、房间预留及厂房参观安排。带 * 为必填项。<br />
                Please complete visitor, travel, room reservation and factory tour information. Fields marked with * are required.
              </p>
            </div>
          </div>
        </motion.div>

        <form className="space-y-4 sm:space-y-6" onSubmit={handleSubmit} noValidate>
          <Section icon="🏢" title="基础来访信息 / Basic Visit Information">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="受邀单位 / Invited Company *" labelBase={labelBase}>
                <input value={form.invitedCompany} onChange={(event) => updateField("invitedCompany", event.target.value)} className={inputBase} placeholder="请输入受邀单位名称 / Enter invited company name" required />
              </Field>

              <Field label="应邀人数 / Number of Visitors *" labelBase={labelBase}>
                <input type="number" min="1" max="30" value={form.visitorCount} onChange={(event) => updateVisitorCount(event.target.value)} className={inputBase} placeholder="请输入人数 / Enter number of visitors" required />
                <p className={hintBase}>填写人数后，系统会自动生成对应数量的应邀人员信息。 / Visitor fields will be generated automatically.</p>
              </Field>

              <Field label="手机号码 / Mobile Number *" labelBase={labelBase}>
                <input type="tel" value={form.mobile} onChange={(event) => updateField("mobile", event.target.value)} className={inputBase} placeholder="请输入手机号码 / Enter mobile number" required />
              </Field>

              <Field label="邮箱 / Email（选填 / Optional）" labelBase={labelBase}>
                <input type="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} className={inputBase} placeholder="请输入邮箱 / Enter email address" />
              </Field>

              <Field label="到访时间 / Arrival Date & Time *" labelBase={labelBase}>
                <input type="datetime-local" value={form.arrivalTime} onChange={(event) => updateField("arrivalTime", event.target.value)} className={inputBase} required />
              </Field>

              <Field label="离开时间（预计）/ Estimated Departure Date & Time *" labelBase={labelBase}>
                <input type="datetime-local" value={form.departureTime} onChange={(event) => updateField("departureTime", event.target.value)} className={inputBase} required />
              </Field>
            </div>
          </Section>

          <Section icon="👥" title={`应邀人员信息 / Visitor Information（${visitors.length} 人 / Person${visitors.length > 1 ? "s" : ""}）`}>
            <div className="space-y-4">
              {visitors.map((visitor, index) => (
                <motion.div key={index} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <span>👤</span>
                    应邀人 {index + 1} / Visitor {index + 1}
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="应邀人姓名 / Visitor Name *" labelBase={labelBase}>
                      <input value={visitor.name} onChange={(event) => updateVisitor(index, "name", event.target.value)} className={inputBase} placeholder="请输入姓名 / Enter full name" required />
                    </Field>
                    <Field label="应邀人职位 / Job Title *" labelBase={labelBase}>
                      <input value={visitor.jobTitle} onChange={(event) => updateVisitor(index, "jobTitle", event.target.value)} className={inputBase} placeholder="请输入职位 / Enter job title" required />
                    </Field>
                  </div>
                </motion.div>
              ))}
            </div>
          </Section>

          <Section icon="🏨" title="房间预留 / Room Reservation">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="房间预留数量 / Number of Reserved Rooms *" labelBase={labelBase}>
                <input type="number" min="0" value={form.roomCount} onChange={(event) => updateField("roomCount", event.target.value)} className={inputBase} placeholder="请输入房间数量，如 0 / 1 / 2 / Enter room quantity" required />
              </Field>

              <Field label="住宿天数 / Number of Nights" labelBase={labelBase}>
                <input type="text" value={stayDays === "" ? "" : `${stayDays} 晚 / ${stayDays} night${stayDays > 1 ? "s" : ""}`} className={`${inputBase} bg-slate-100 text-slate-600`} placeholder="根据入住和退房日期自动计算 / Auto calculated" readOnly />
              </Field>

              <Field label="入住月日 / Check-in Date *" labelBase={labelBase}>
                <input type="date" value={form.checkInDate} onChange={(event) => updateField("checkInDate", event.target.value)} className={inputBase} required />
              </Field>

              <Field label="退房月日 / Check-out Date *" labelBase={labelBase}>
                <input type="date" value={form.checkOutDate} onChange={(event) => updateField("checkOutDate", event.target.value)} className={inputBase} required />
                {form.checkInDate && form.checkOutDate && stayDays === 0 && (
                  <p className="mt-1 text-xs text-red-500">退房日期需晚于入住日期 / Check-out date must be later than check-in date.</p>
                )}
              </Field>
            </div>
          </Section>

          <Section icon="🚗" title="出行方式与接送信息 / Transportation & Pickup Service">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="出行方式 / Transportation Method *" labelBase={labelBase}>
                <div className="grid grid-cols-1 gap-3 min-[390px]:grid-cols-3">
                  {TRANSPORT_OPTIONS.map((item) => (
                    <button type="button" key={item.zh} onClick={() => updateField("transportMethod", item.zh)} className={`flex min-h-[64px] flex-row items-center justify-start gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition min-[390px]:min-h-[72px] min-[390px]:flex-col min-[390px]:justify-center min-[390px]:gap-1 ${form.transportMethod === item.zh ? "border-slate-900 bg-slate-900 text-white shadow-sm" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
                      <span className="text-lg">{item.zh === "高铁" ? "🚄" : item.zh === "飞机" ? "✈" : "🚘"}</span>
                      <span>{item.zh}</span>
                      <span className="text-xs leading-4 opacity-75">{item.en}</span>
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="是否需要接机/接站服务 / Pickup Service Required *" labelBase={labelBase}>
                <select value={form.pickupRequired} onChange={(event) => updateField("pickupRequired", event.target.value)} className={inputBase} required>
                  <option value="否">否 / No</option>
                  <option value="是">是 / Yes</option>
                </select>
              </Field>
            </div>

            <motion.div key={form.transportMethod} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:mt-5 sm:p-5">
              {form.transportMethod === "飞机" && (
                <div className="grid gap-5 md:grid-cols-3">
                  <Field label="航班号 / Flight No. *" labelBase={labelBase}>
                    <input value={form.flightNo} onChange={(event) => updateField("flightNo", event.target.value)} className={inputBase} placeholder="如 CA1234 / e.g. CA1234" required />
                  </Field>
                  <Field label="到达机场 / Arrival Airport *" labelBase={labelBase}>
                    <input value={form.arrivalAirport} onChange={(event) => updateField("arrivalAirport", event.target.value)} className={inputBase} placeholder="请输入到达机场 / Enter arrival airport" required />
                  </Field>
                  <Field label="到达时间 / Arrival Time *" labelBase={labelBase}>
                    <input type="datetime-local" value={form.flightArrivalTime} onChange={(event) => updateField("flightArrivalTime", event.target.value)} className={inputBase} required />
                  </Field>
                </div>
              )}

              {form.transportMethod === "高铁" && (
                <div className="grid gap-5 md:grid-cols-3">
                  <Field label="车次 / Train No. *" labelBase={labelBase}>
                    <input value={form.trainNo} onChange={(event) => updateField("trainNo", event.target.value)} className={inputBase} placeholder="如 G1234 / e.g. G1234" required />
                  </Field>
                  <Field label="到达站 / Arrival Station *" labelBase={labelBase}>
                    <input value={form.arrivalStation} onChange={(event) => updateField("arrivalStation", event.target.value)} className={inputBase} placeholder="请输入到达站 / Enter arrival station" required />
                  </Field>
                  <Field label="到达时间 / Arrival Time *" labelBase={labelBase}>
                    <input type="datetime-local" value={form.trainArrivalTime} onChange={(event) => updateField("trainArrivalTime", event.target.value)} className={inputBase} required />
                  </Field>
                </div>
              )}

              {form.transportMethod === "自驾" && (
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="车牌号 / License Plate No. *" labelBase={labelBase}>
                    <input value={form.licensePlateNo} onChange={(event) => updateField("licensePlateNo", event.target.value)} className={inputBase} placeholder="请输入车牌号 / Enter license plate number" required />
                  </Field>
                  <Field label="车辆数量 / Number of Vehicles *" labelBase={labelBase}>
                    <input type="number" min="1" value={form.vehicleCount} onChange={(event) => updateField("vehicleCount", event.target.value)} className={inputBase} placeholder="请输入车辆数量 / Enter number of vehicles" required />
                  </Field>
                </div>
              )}

              {form.pickupRequired === "是" && form.transportMethod !== "自驾" && (
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  <Field label="接送人数 / Number of Passengers" labelBase={labelBase}>
                    <input type="number" min="1" value={form.pickupPassengerCount} onChange={(event) => updateField("pickupPassengerCount", event.target.value)} className={inputBase} placeholder="请输入接送人数 / Enter number of passengers" />
                  </Field>
                  <Field label="接送备注 / Pickup Notes" labelBase={labelBase}>
                    <input value={form.pickupNotes} onChange={(event) => updateField("pickupNotes", event.target.value)} className={inputBase} placeholder="如行李数量、特殊接待要求等 / Luggage, special requirements, etc." />
                  </Field>
                </div>
              )}
            </motion.div>
          </Section>

          <Section icon="🏭" title="厂房参观安排 / Factory Tour Arrangement">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="下午厂房参观时间 / Afternoon Factory Tour Time *" labelBase={labelBase}>
                <select value={form.factoryTourTime} onChange={(event) => updateField("factoryTourTime", event.target.value)} className={inputBase} required>
                  {VISIT_TIME_OPTIONS.map((time) => <option key={time}>{time}</option>)}
                </select>
              </Field>
              <Field label="备注 / Remarks" labelBase={labelBase}>
                <input value={form.remarks} onChange={(event) => updateField("remarks", event.target.value)} className={inputBase} placeholder="可填写参观人数变化、特殊需求等 / Visitor changes or special requirements" />
              </Field>
            </div>
          </Section>

          {message && (
            <div className={`rounded-2xl p-4 text-sm ${message.includes("成功") || message.includes("successfully") ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-red-50 text-red-700 ring-1 ring-red-200"}`}>
              {message}
            </div>
          )}

          <div className="sticky bottom-0 z-10 -mx-3 flex flex-col-reverse gap-3 rounded-t-2xl bg-white/95 p-4 shadow-lg ring-1 ring-slate-200 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:rounded-3xl sm:bg-white sm:p-5 sm:shadow-sm">
            <button type="button" className="w-full rounded-xl border border-slate-200 px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:w-auto">
              保存草稿 / Save Draft
            </button>
            <button
  type="button"
  onClick={handleSubmit}
  disabled={submitting}
  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400 sm:w-auto"
>
  <span>➤</span>
  {submitting ? "提交中 / Submitting..." : "提交访问申请 / Submit Application"}
</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Section({ icon, title, children }) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:rounded-3xl sm:p-6">
      <div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-4 sm:mb-5 sm:items-center">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-base text-slate-700 sm:h-10 sm:w-10 sm:text-lg">
          {icon}
        </div>
        <h2 className="min-w-0 break-words text-base font-semibold leading-6 text-slate-900 sm:text-lg">{title}</h2>
      </div>
      {children}
    </motion.section>
  );
}

function Field({ label, labelBase, children }) {
  return (
    <label className="block min-w-0">
      <span className={`${labelBase} break-words`}>{label}</span>
      {children}
    </label>
  );
}
