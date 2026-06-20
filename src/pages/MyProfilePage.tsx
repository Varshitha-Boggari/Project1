import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollReveal } from "@/components/ui/motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import {
  User,
  Mail,
  Phone,
  Calendar,
  Users,
  Globe,
  ChevronLeft,
  Edit2,
  Check,
  X,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const languages = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "kn", label: "Kannada" },
  { value: "ml", label: "Malayalam" },
  { value: "mr", label: "Marathi" },
  { value: "gu", label: "Gujarati" },
  { value: "bn", label: "Bengali" },
  { value: "pa", label: "Punjabi" },
];

const months = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

// Generate days 1-31
const days = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1).padStart(2, "0"),
  label: String(i + 1),
}));

// Generate years from 1940 to current year
const currentYear = new Date().getFullYear();
const years = Array.from({ length: currentYear - 1940 + 1 }, (_, i) => ({
  value: String(currentYear - i),
  label: String(currentYear - i),
}));

export default function MyProfilePage() {
  const { user, isAuthenticated, updateProfile } = useAuth();
  
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState({
    username: "",
    phone: "",
    dateOfBirth: "",
    gender: "" as "" | "male" | "female" | "other",
    preferredLanguage: "",
  });

  // Parse date into day, month, year for the select dropdowns
  const parsedDate = editData.dateOfBirth ? {
    year: editData.dateOfBirth.split("-")[0] || "",
    month: editData.dateOfBirth.split("-")[1] || "",
    day: editData.dateOfBirth.split("-")[2] || "",
  } : { year: "", month: "", day: "" };

  const updateDatePart = (part: "year" | "month" | "day", value: string) => {
    const newDate = {
      ...parsedDate,
      [part]: value,
    };
    // Only set full date if all parts are filled
    if (newDate.year && newDate.month && newDate.day) {
      setEditData({ ...editData, dateOfBirth: `${newDate.year}-${newDate.month}-${newDate.day}` });
    } else if (value === "") {
      // If clearing a part, also clear the full date
      setEditData({ ...editData, dateOfBirth: "" });
    } else {
      // Store partial date
      setEditData({ ...editData, dateOfBirth: `${newDate.year || "0000"}-${newDate.month || "00"}-${newDate.day || "00"}` });
    }
  };

  // Initialize edit data when user changes
  useEffect(() => {
    if (user) {
      setEditData({
        username: user.username || "",
        phone: user.phone || "",
        dateOfBirth: user.date_of_birth || "",
        gender: (user.gender as "" | "male" | "female" | "other") || "",
        preferredLanguage: user.preferred_language || "en",
      });
    }
  }, [user]);

  const handleEditToggle = () => {
    if (isEditing && user) {
      // Reset to original values when canceling
      setEditData({
        username: user.username || "",
        phone: user.phone || "",
        dateOfBirth: user.date_of_birth || "",
        gender: (user.gender as "" | "male" | "female" | "other") || "",
        preferredLanguage: user.preferred_language || "en",
      });
    }
    setIsEditing(!isEditing);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const success = await updateProfile({
      username: editData.username || undefined,
      phone: editData.phone || undefined,
      dateOfBirth: editData.dateOfBirth || undefined,
      gender: editData.gender || undefined,
      preferredLanguage: editData.preferredLanguage || undefined,
    });
    setIsSaving(false);
    if (success) {
      setIsEditing(false);
    }
  };

  const getLanguageLabel = (value: string) => {
    return languages.find(l => l.value === value)?.label || value;
  };

  const getGenderLabel = (value: string) => {
    switch (value) {
      case "male": return "Male";
      case "female": return "Female";
      case "other": return "Other";
      default: return "Not specified";
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "Not specified";
    try {
      return new Date(dateString).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-6">
          <Card className="p-6 text-center">
            <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">Not Logged In</h2>
            <p className="text-muted-foreground mb-4">Please sign in to view your profile</p>
            <Link to="/auth">
              <Button variant="hero">Sign In</Button>
            </Link>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6 pb-24 md:pb-6">
        {/* Header */}
        <ScrollReveal>
          <div className="mb-4 md:mb-6">
            <Link to="/profile" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-3 md:mb-4">
              <ChevronLeft className="h-5 w-5" />
              <span>Back</span>
            </Link>
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h1 className="text-xl md:text-3xl font-bold text-foreground">
                  My Profile
                </h1>
                <p className="text-sm md:text-base text-muted-foreground mt-1 truncate">
                  Manage your personal information
                </p>
              </div>
              {!isEditing ? (
                <Button variant="outline" size="sm" onClick={handleEditToggle} className="gap-2 shrink-0">
                  <Edit2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Edit</span>
                </Button>
              ) : (
                <div className="flex gap-2 shrink-0">
                  <Button variant="ghost" size="sm" onClick={handleEditToggle} disabled={isSaving}>
                    <X className="h-4 w-4" />
                  </Button>
                  <Button variant="default" size="sm" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </ScrollReveal>

        {/* Profile Avatar */}
        <ScrollReveal delay={0.1}>
          <Card className="p-4 md:p-6 mb-4 md:mb-6">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border-2 border-primary/20 shrink-0">
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.username || "Profile"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 md:h-10 md:w-10 text-primary" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg md:text-xl font-bold text-foreground truncate">
                  {user.username || "User"}
                </h2>
                <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded-full capitalize">
                  {user.role}
                </span>
              </div>
            </div>
          </Card>
        </ScrollReveal>

        {/* Profile Details */}
        <ScrollReveal delay={0.2}>
          <Card className="divide-y divide-border">
            {/* Username */}
            <div className="p-3 md:p-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <User className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs md:text-sm text-muted-foreground">Username</p>
                  {isEditing ? (
                    <Input
                      value={editData.username}
                      onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                      placeholder="Enter username"
                      className="mt-1.5 h-10"
                    />
                  ) : (
                    <p className="font-medium text-foreground text-sm md:text-base truncate">{user.username || "Not specified"}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Email (Read-only) */}
            <div className="p-3 md:p-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs md:text-sm text-muted-foreground">Email</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-foreground text-sm md:text-base truncate">{user.email}</p>
                    {user.is_verified && (
                      <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full shrink-0">
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Phone */}
            <div className="p-3 md:p-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <Phone className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs md:text-sm text-muted-foreground">Phone Number</p>
                  {isEditing ? (
                    <Input
                      type="tel"
                      value={editData.phone}
                      onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                      placeholder="Enter phone number"
                      className="mt-1.5 h-10"
                    />
                  ) : (
                    <p className="font-medium text-foreground text-sm md:text-base">{user.phone || "Not specified"}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Date of Birth */}
            <div className="p-3 md:p-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <Calendar className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs md:text-sm text-muted-foreground">Date of Birth</p>
                  {isEditing ? (
                    <div className="mt-1.5 grid grid-cols-3 gap-2">
                      <Select
                        value={parsedDate.day}
                        onValueChange={(value) => updateDatePart("day", value)}
                      >
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="Day" />
                        </SelectTrigger>
                        <SelectContent>
                          {days.map((day) => (
                            <SelectItem key={day.value} value={day.value}>
                              {day.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={parsedDate.month}
                        onValueChange={(value) => updateDatePart("month", value)}
                      >
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="Month" />
                        </SelectTrigger>
                        <SelectContent>
                          {months.map((month) => (
                            <SelectItem key={month.value} value={month.value}>
                              {month.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={parsedDate.year}
                        onValueChange={(value) => updateDatePart("year", value)}
                      >
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="Year" />
                        </SelectTrigger>
                        <SelectContent>
                          {years.map((year) => (
                            <SelectItem key={year.value} value={year.value}>
                              {year.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <p className="font-medium text-foreground text-sm md:text-base">{formatDate(user.date_of_birth || "")}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Gender */}
            <div className="p-3 md:p-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <Users className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs md:text-sm text-muted-foreground">Gender</p>
                  {isEditing ? (
                    <Select
                      value={editData.gender}
                      onValueChange={(value) => setEditData({ ...editData, gender: value as "" | "male" | "female" | "other" })}
                    >
                      <SelectTrigger className="mt-1.5 h-10">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="font-medium text-foreground text-sm md:text-base">{getGenderLabel(user.gender || "")}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Preferred Language */}
            <div className="p-3 md:p-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <Globe className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs md:text-sm text-muted-foreground">Preferred Language</p>
                  {isEditing ? (
                    <Select
                      value={editData.preferredLanguage}
                      onValueChange={(value) => setEditData({ ...editData, preferredLanguage: value })}
                    >
                      <SelectTrigger className="mt-1.5 h-10">
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map((lang) => (
                          <SelectItem key={lang.value} value={lang.value}>
                            {lang.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="font-medium text-foreground text-sm md:text-base">{getLanguageLabel(user.preferred_language || "en")}</p>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </ScrollReveal>

        {/* Account Info */}
        <ScrollReveal delay={0.3}>
          <Card className="mt-4 md:mt-6 p-3 md:p-4">
            <p className="text-xs md:text-sm text-muted-foreground">
              Member since {user.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', {
                month: 'long',
                year: 'numeric'
              }) : 'N/A'}
            </p>
          </Card>
        </ScrollReveal>
      </div>
    </Layout>
  );
}
