import React, { useState, useEffect, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Api } from "../../api/axios";
import { AttendanceGrid } from "../../components/AttendanceGrid";
import { useStudentAuth } from "../../context/StudentContext";
import { LoadingSpinner } from "../../components/Loading";

export const StudentDashboard = () => {
  const [activeTab, setActiveTab] = useState("scanner");
  const [attendanceData, setAttendanceData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scanResult, setScanResult] = useState("");
  const [scanStatus, setScanStatus] = useState("idle"); // idle, success, error
  const [scanMessage, setScanMessage] = useState("");
  const [isProcessingQR, setIsProcessingQR] = useState(false);
  const [canScan, setCanScan] = useState(true); // new: control scanning cooldown

  const { student } = useStudentAuth();

  // ------------------ Attendance Fetch ------------------
  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const { data } = await Api.get("/student/student-attendance");
      if (data.success) {
        const transformed = [];
        data.matrix.forEach((row) => {
          data.subjects.forEach((subject) => {
            if (!subject) return; // skip null subjects
            transformed.push({
              date: row.date,
              subject,
              status: row[subject],
              time: row.time || null,
            });
          });
        });
        setAttendanceData(transformed);
      } else {
        setAttendanceData([]);
      }
    } catch (err) {
      console.error("Error fetching attendance:", err);
      setAttendanceData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "attendance") {
      fetchAttendance();
    }
  }, [activeTab]);

  // ------------------ QR Scan Handler ------------------
  const handleQRScan = async (decodedText) => {
    if (!canScan) return; // ignore scans during cooldown
    setCanScan(false); // disable scanning for 5 seconds

    setScanResult(decodedText);
    setIsProcessingQR(true);
    setScanStatus("idle");
    setScanMessage("Processing QR code...");

    try {
      const { data } = await Api.get(`/qrscanner?token=${decodedText}`);
      if (data.success) {
        setScanStatus("success");
        setScanMessage(data.message || "Attendance marked successfully");

        // Auto-redirect if decoded text is a URL
        try {
          const url = new URL(decodedText);
          setTimeout(() => {
            window.location.href = url.href;
          }, 2000);
        } catch {
          // Not a URL → just show success message
        }
      } else {
        setScanStatus("error");
        setScanMessage(data.message || "Failed to process QR code");
      }
    } catch (error) {
      setScanStatus("error");
      setScanMessage(
        error.response?.data?.message || "Network error. Please try again."
      );
      console.error("QR Scanner API Error:", error);
    } finally {
      setIsProcessingQR(false);

      // Re-enable scanning after 5 seconds
      setTimeout(() => setCanScan(true), 5000);
    }
  };

  // ------------------ QR Scanner Component ------------------
  const QrScanner = () => {
    const html5QrCodeRef = useRef(null);

    useEffect(() => {
      const elementId = "reader";

      if (html5QrCodeRef.current && html5QrCodeRef.current.getState() === 2) {
        html5QrCodeRef.current.stop().catch(console.error);
      }

      html5QrCodeRef.current = new Html5Qrcode(elementId);
      const config = { fps: 10, qrbox: { width: 250, height: 250 } };

      html5QrCodeRef.current
        .start(
          { facingMode: "environment" },
          config,
          handleQRScan,
          () => {} // ignore scan errors
        )
        .catch(console.error);

      return () => {
        if (html5QrCodeRef.current && html5QrCodeRef.current.getState() === 2) {
          html5QrCodeRef.current.stop().catch(console.error);
        }
      };
    }, []);

    if (!student) {
      return <LoadingSpinner />;
    }

    return (
      <div className="flex flex-col items-center">
        <h2 className="text-lg sm:text-xl font-semibold text-[#E0F2FE] mb-4 text-center">
          Scan QR Code for Attendance
        </h2>
        <div
          id="reader"
          className={`w-full max-w-sm sm:max-w-md bg-black rounded-lg ${
            !canScan ? "opacity-50" : ""
          }`}
        />

        {(scanResult || isProcessingQR) && (
          <div
            className={`mt-4 p-4 rounded-lg w-full max-w-sm sm:max-w-md text-center ${
              isProcessingQR
                ? "bg-[#00A4CC] text-white"
                : scanStatus === "success"
                ? "bg-[#4CAF50] text-white"
                : scanStatus === "error"
                ? "bg-[#F44336] text-white"
                : "bg-[#091E36] text-[#E0F2FE]"
            }`}
          >
            {isProcessingQR && (
              <div className="flex items-center justify-center mb-2">
                <i className="ri-loader-4-line animate-spin text-xl mr-2"></i>
              </div>
            )}
            <p className="text-sm sm:text-base">{scanMessage}</p>
            {scanResult && !isProcessingQR && (
              <p className="text-xs sm:text-sm mt-2 opacity-80 break-all">
                Token: {scanResult}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  if (!student) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-[#031122] p-3 sm:p-6 font-['Inter']">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-[#091E36] rounded-xl shadow-lg p-4 sm:p-6 mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
            <div className="w-full sm:w-auto">
              <h1 className="text-xl sm:text-2xl font-bold text-[#E0F2FE]">
                Student Dashboard
              </h1>
              <p className="text-sm sm:text-base text-[#B9D7F0]">
                Welcome back, {student.name}
              </p>
            </div>
            <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto justify-end">
              <div className="bg-[#00A4CC] text-white px-3 py-1 sm:px-4 sm:py-2 rounded-lg">
                <span className="font-semibold text-xs sm:text-sm">
                  {student.course}
                </span>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#00A4CC] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-lg">
                {student.name.charAt(0)}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-[#091E36] rounded-xl shadow-lg mb-4 sm:mb-6">
          <div className="flex border-b border-[#0f2a4d]">
            <button
              className={`py-3 sm:py-4 px-4 sm:px-6 font-medium text-sm sm:text-lg flex items-center flex-1 sm:flex-none justify-center sm:justify-start ${
                activeTab === "scanner"
                  ? "text-[#00A4CC] border-b-2 border-[#00A4CC]"
                  : "text-[#B9D7F0]"
              }`}
              onClick={() => setActiveTab("scanner")}
            >
              <i className="ri-qr-scan-line mr-1 sm:mr-2"></i>
              <span className="hidden sm:inline">QR Scanner</span>
              <span className="sm:hidden">Scanner</span>
            </button>
            <button
              className={`py-3 sm:py-4 px-4 sm:px-6 font-medium text-sm sm:text-lg flex items-center flex-1 sm:flex-none justify-center sm:justify-start ${
                activeTab === "attendance"
                  ? "text-[#00A4CC] border-b-2 border-[#00A4CC]"
                  : "text-[#B9D7F0]"
              }`}
              onClick={() => setActiveTab("attendance")}
            >
              <i className="ri-calendar-event-line mr-1 sm:mr-2"></i>
              <span className="hidden sm:inline">My Attendance</span>
              <span className="sm:hidden">Attendance</span>
            </button>
          </div>

          <div className="p-4 sm:p-6">
            {activeTab === "scanner" ? (
              <QrScanner />
            ) : (
              <div>
                <h2 className="text-lg sm:text-xl font-semibold text-[#E0F2FE] mb-4">
                  My Attendance Records
                </h2>
                <AttendanceGrid attendanceData={attendanceData} loading={loading} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
