import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api";

export const FACULTY_ACCOUNTS = [
  {
    id: 1,
    name: "Dr. Harshad B. Prajapati",
    shortName: "HBP",
    email: "harshad.prajapati@ddu.ac.in",
    password: "password123",
    department: "Information Technology",
    designation: "Professor",
    avatar: "/faculty/2-HBP.jpg",
    role: "FACULTY",
  },
  {
    id: 2,
    name: "Dr. Anand K. Patel",
    shortName: "AKP",
    email: "anand.patel@ddu.ac.in",
    password: "password123",
    department: "Information Technology",
    designation: "Associate Professor",
    avatar: "/faculty/17-akp.jpg",
    role: "FACULTY",
  },
  {
    id: 3,
    name: "Prof. Sandeep R. Suthar",
    shortName: "SRS",
    email: "sandeep.suthar@ddu.ac.in",
    password: "password123",
    department: "Information Technology",
    designation: "Assistant Professor",
    avatar: "/faculty/10-SRS.jpg",
    role: "FACULTY",
  },
  {
    id: 4,
    name: "Prof. Deepak C. Vegda",
    shortName: "DCV",
    email: "deepak.vegda@ddu.ac.in",
    password: "password123",
    department: "Information Technology",
    designation: "Assistant Professor",
    avatar: "/faculty/13-DCV.jpg",
    role: "FACULTY",
  },
  {
    id: 5,
    name: "Dr. Vipul K. Dabhi",
    shortName: "VKD",
    email: "vipul.dabhi@ddu.ac.in",
    password: "password123",
    department: "Information Technology",
    designation: "Professor & Head",
    avatar: "/faculty/1-VKD.jpg",
    role: "ADMIN",
  },
  {
    id: 6,
    name: "Prof. Nikita Desai",
    shortName: "NKD",
    email: "nikita.desai@ddu.ac.in",
    password: "password123",
    department: "Information Technology",
    designation: "Associate Professor",
    avatar: "/faculty/3-NKD1.jpg",
    role: "FACULTY",
  },
  {
    id: 7,
    name: "Prof. Archana N. Vyas",
    shortName: "ANV",
    email: "archana.vyas@ddu.ac.in",
    password: "password123",
    department: "Information Technology",
    designation: "Assistant Professor",
    avatar: "/faculty/12-ANV.jpg",
    role: "FACULTY",
  },
  {
    id: 8,
    name: "Prof. Sunil K. Vithlani",
    shortName: "SKV",
    email: "sunil.vithlani@ddu.ac.in",
    password: "password123",
    department: "Information Technology",
    designation: "Assistant Professor",
    avatar: "/faculty/14-SKV.jpg",
    role: "FACULTY",
  },
];


const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [faculty, setFaculty] = useState(() => {
    try {
      localStorage.removeItem("faculty_user");
      const saved = sessionStorage.getItem("faculty_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Independent per-faculty password store persisted in localStorage
  const [facultyPasswords, setFacultyPasswords] = useState(() => {
    try {
      const stored = localStorage.getItem("faculty_passwords");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const [googleClientId, setGoogleClientId] = useState(() => {
    return localStorage.getItem("google_client_id") || "";
  });

  const [incomingCount, setIncomingCount] = useState(0);

  useEffect(() => {
    if (faculty) {
      sessionStorage.setItem("faculty_user", JSON.stringify(faculty));
      refreshNotifications();

      const timer = setInterval(() => {
        refreshNotifications();
      }, 2500);

      return () => clearInterval(timer);
    } else {
      sessionStorage.removeItem("faculty_user");
      setIncomingCount(0);
    }
  }, [faculty?.email]);

  const refreshNotifications = async () => {
    if (!faculty?.email) return;
    try {
      const res = await api.facultyNotifications(faculty.email);
      setIncomingCount(res?.count || 0);
    } catch {
      // ignore
    }
  };

  const getFacultyPassword = (email) => {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (facultyPasswords[cleanEmail]) {
      return facultyPasswords[cleanEmail];
    }
    const matched = FACULTY_ACCOUNTS.find((f) => f.email.toLowerCase() === cleanEmail);
    return matched ? matched.password : "password123";
  };

  const loginWithCredentials = async (inputEmail, inputPassword) => {
    const cleanEmail = (inputEmail || "").trim().toLowerCase();
    const cleanPass = (inputPassword || "").trim();

    if (!cleanEmail || !cleanPass) {
      return { success: false, error: "Please enter both email and password." };
    }

    const matched = FACULTY_ACCOUNTS.find(
      (f) => f.email.toLowerCase() === cleanEmail
    );

    if (!matched) {
      return {
        success: false,
        error: "Unrecognized institutional email. Only authorized faculty can log in.",
      };
    }

    // Try backend authentication first
    let backendSuccess = false;
    try {
      const res = await api.authLogin(cleanEmail, cleanPass);
      if (res?.success) {
        backendSuccess = true;
      }
    } catch (err) {
      const msg = err?.message || "";
      if (msg.includes("Incorrect password")) {
        return {
          success: false,
          error: "Incorrect password. Please verify your credentials or click 'Forgot Password?'.",
        };
      }
      if (msg.includes("Unrecognized")) {
        return {
          success: false,
          error: "Unrecognized institutional email. Only authorized faculty can log in.",
        };
      }
      // If backend unreachable, fall back to local credentials check
    }

    if (!backendSuccess) {
      const expectedPass = facultyPasswords[cleanEmail] || matched.password;
      if (expectedPass !== cleanPass) {
        return {
          success: false,
          error: "Incorrect password. Please verify your credentials or click 'Forgot Password?'.",
        };
      }
    }

    const userProfile = {
      ...matched,
      password: cleanPass,
    };
    setFaculty(userProfile);
    return { success: true, faculty: userProfile };
  };

  // Request password reset - generates an independent 6-digit OTP for this faculty email
  const requestPasswordReset = async (inputEmail) => {
    const cleanEmail = (inputEmail || "").trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: "Please enter your faculty institutional email address." };
    }

    const matched = FACULTY_ACCOUNTS.find(
      (f) => f.email.toLowerCase() === cleanEmail
    );

    if (!matched) {
      return {
        success: false,
        error: "No authorized faculty account found for this institutional email address.",
      };
    }

    let otp = Math.floor(100000 + Math.random() * 900000).toString();
    try {
      const res = await api.authForgotPassword(cleanEmail);
      if (res?.otp) {
        otp = res.otp;
      }
    } catch {
      // Offline fallback
    }

    sessionStorage.setItem(
      `reset_otp_${cleanEmail}`,
      JSON.stringify({ otp, expiresAt: Date.now() + 15 * 60 * 1000 })
    );

    return {
      success: true,
      email: cleanEmail,
      otp,
      faculty: matched,
      message: `A 6-digit verification code has been dispatched to ${cleanEmail}.`,
    };
  };

  // Verify the OTP code for this specific faculty email
  const verifyResetOtp = async (inputEmail, inputOtp) => {
    const cleanEmail = (inputEmail || "").trim().toLowerCase();
    const cleanOtp = (inputOtp || "").trim();

    try {
      const res = await api.authVerifyOtp(cleanEmail, cleanOtp);
      if (res?.success) return { success: true };
    } catch (err) {
      const msg = err?.message || "";
      if (msg.includes("Invalid verification code")) {
        return { success: false, error: "Invalid verification code. Please check and try again." };
      }
    }

    // Local fallback check
    const stored = sessionStorage.getItem(`reset_otp_${cleanEmail}`);
    if (stored) {
      try {
        const { otp, expiresAt } = JSON.parse(stored);
        if (Date.now() > expiresAt) {
          return { success: false, error: "Verification code has expired. Please request a new one." };
        }
        if (otp === cleanOtp) {
          return { success: true };
        }
      } catch {}
    }

    return { success: false, error: "Invalid verification code. Please try again." };
  };

  // Reset password independently for this faculty member
  const resetPassword = async (inputEmail, inputOtp, newPassword) => {
    const cleanEmail = (inputEmail || "").trim().toLowerCase();
    const cleanOtp = (inputOtp || "").trim();
    const cleanNewPass = (newPassword || "").trim();

    if (cleanNewPass.length < 6) {
      return { success: false, error: "Password must be at least 6 characters in length." };
    }

    try {
      await api.authResetPassword(cleanEmail, cleanOtp, cleanNewPass);
    } catch {
      // Proceed with persistent local update
    }

    const updated = {
      ...facultyPasswords,
      [cleanEmail]: cleanNewPass,
    };
    setFacultyPasswords(updated);
    localStorage.setItem("faculty_passwords", JSON.stringify(updated));

    sessionStorage.removeItem(`reset_otp_${cleanEmail}`);

    return {
      success: true,
      email: cleanEmail,
      message: `Password for ${cleanEmail} has been updated successfully.`,
    };
  };

  const loginWithGoogle = (googleUserData) => {
    const matched = FACULTY_ACCOUNTS.find(
      (f) => f.email.toLowerCase() === googleUserData.email?.toLowerCase()
    );

    if (matched) {
      setFaculty(matched);
      return { success: true };
    }

    const newProfile = {
      id: Date.now(),
      name: googleUserData.name || "Faculty Member",
      email: googleUserData.email,
      department: "Information Technology",
      designation: "Faculty Member",
      avatar: googleUserData.picture,
      isGoogleAuth: true,
    };
    setFaculty(newProfile);
    return { success: true };
  };

  const logout = () => {
    sessionStorage.removeItem("faculty_user");
    localStorage.removeItem("faculty_user");
    setFaculty(null);
  };

  const updateGoogleClientId = (id) => {
    setGoogleClientId(id);
    localStorage.setItem("google_client_id", id);
  };

  const isAdmin =
    faculty?.role === "ADMIN" ||
    faculty?.email?.toLowerCase() === "vipul.dabhi@ddu.ac.in";

  return (
    <AuthContext.Provider
      value={{
        faculty,
        isAdmin,
        FACULTY_ACCOUNTS,
        loginWithCredentials,
        loginWithGoogle,
        logout,
        googleClientId,
        updateGoogleClientId,
        incomingCount,
        refreshNotifications,
        getFacultyPassword,
        requestPasswordReset,
        verifyResetOtp,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
