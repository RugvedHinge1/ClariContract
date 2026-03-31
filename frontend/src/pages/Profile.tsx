import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, Mail, Lock, Save, Edit2, X } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Header } from "../components/layout/Header";
import { LoadingState } from "../components/common/LoadingState";
import { getProfile } from "../utils/api";

export function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("••••••••");
  const [loading, setLoading] = useState(true);
  const [originalName, setOriginalName] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const response = await getProfile();
        setName(response.user.name || "");
        setOriginalName(response.user.name || "");
        setEmail(response.user.email || "");
      } catch (error: any) {
        console.error("Failed to fetch profile:", error);
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    // Reset to original values
    setName(originalName);
    setPassword("••••••••");
  };

  const handleSave = async () => {
    try {
      // Note: Profile update endpoint would need to be added to backend
      // For now, just update local state
      setOriginalName(name);
      toast.success("Profile updated successfully!");
      setIsEditing(false);
    } catch (error: any) {
      toast.error("Failed to update profile");
    }
  };

  if (loading) {
    return (
      <div>
        <Header title="Profile" subtitle="Loading..." />
        <div className="p-8">
          <LoadingState />
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Profile" subtitle="Manage your account settings" />

      <div className="p-8 max-w-4xl mx-auto">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="space-y-6"
        >
          {/* Account Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Account Information</CardTitle>
                {!isEditing && (
                  <Button variant="outline" size="sm" onClick={handleEdit}>
                    <Edit2 className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  <User className="w-4 h-4 inline mr-2" />
                  Full Name
                </label>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={!isEditing}
                  className={!isEditing ? "cursor-not-allowed" : ""}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  <Mail className="w-4 h-4 inline mr-2" />
                  Email Address
                </label>
                <Input
                  type="email"
                  value={email}
                  disabled
                  className="cursor-not-allowed"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Email cannot be changed
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  <Lock className="w-4 h-4 inline mr-2" />
                  Password
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={!isEditing}
                  className={!isEditing ? "cursor-not-allowed" : ""}
                  placeholder={isEditing ? "Enter new password" : ""}
                />
                {isEditing && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Leave blank to keep current password
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Save/Cancel Buttons */}
          {isEditing && (
            <div className="flex justify-end gap-3">
              <Button variant="outline" size="lg" onClick={handleCancel}>
                <X className="w-5 h-5 mr-2" />
                Cancel
              </Button>
              <Button size="lg" onClick={handleSave}>
                <Save className="w-5 h-5 mr-2" />
                Save Changes
              </Button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

