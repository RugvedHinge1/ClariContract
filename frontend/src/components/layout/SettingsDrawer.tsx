import { useState, useEffect } from "react";
import { Sun, Trash2, User, LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Select } from "../ui/select";
import { ThemeToggle } from "../ui/theme-toggle";
import { getPreferences, updatePreferences } from "../../utils/api";

export function SettingsDrawer() {
  const [autoSave, setAutoSave] = useState(true);
  const [explanationDetail, setExplanationDetail] = useState<"simple" | "balanced" | "detailed" | "expert">("balanced");
  const [showNegotiation, setShowNegotiation] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        setLoading(true);
        const response = await getPreferences();
        const prefs = response.preferences;
        setAutoSave(prefs.auto_save_analyses);
        setExplanationDetail(prefs.explanation_detail_level);
        setShowNegotiation(prefs.show_negotiation_suggestions);
      } catch (error: any) {
        console.error("Failed to fetch preferences:", error);
        // Use defaults on error
      } finally {
        setLoading(false);
      }
    };

    fetchPreferences();
  }, []);

  const handlePreferenceChange = async (key: string, value: any) => {
    try {
      await updatePreferences({
        [key]: value,
      });
    } catch (error: any) {
      console.error("Failed to update preference:", error);
    }
  };

  const handleDeleteAccount = () => {
    toast.error("Account deletion requires additional confirmation");
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    toast.success("Logged out successfully");
    window.location.href = "/auth?mode=login";
  };

  return (
    <div className="space-y-6">
      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sun className="w-5 h-5 text-primary" />
            Appearance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              Theme
            </label>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <span className="text-sm text-muted-foreground">
                Toggle between light and dark mode
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analysis Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Analysis Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              Explanation Detail Level
            </label>
            <Select 
              value={explanationDetail}
              onChange={(e) => {
                const value = e.target.value as "simple" | "balanced" | "detailed" | "expert";
                setExplanationDetail(value);
                handlePreferenceChange("explanationDetailLevel", value);
              }}
            >
              <option value="simple">Simple - Basic explanations</option>
              <option value="balanced">Balanced - Detailed but concise</option>
              <option value="detailed">Detailed - Comprehensive analysis</option>
              <option value="expert">Expert - Legal terminology</option>
            </Select>
          </div>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-foreground">Auto-save analyses</span>
            <input
              type="checkbox"
              checked={autoSave}
              onChange={(e) => {
                setAutoSave(e.target.checked);
                handlePreferenceChange("autoSaveAnalyses", e.target.checked);
                toast.success(
                  e.target.checked
                    ? "Auto-save enabled"
                    : "Auto-save disabled"
                );
              }}
              className="w-4 h-4 rounded bg-muted border-border text-primary focus:ring-primary"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-foreground">
              Show negotiation suggestions
            </span>
            <input
              type="checkbox"
              checked={showNegotiation}
              onChange={(e) => {
                setShowNegotiation(e.target.checked);
                handlePreferenceChange("showNegotiationSuggestions", e.target.checked);
              }}
              className="w-4 h-4 rounded bg-muted border-border text-primary focus:ring-primary"
            />
          </label>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/20">
        <CardHeader>
          <CardTitle className="text-lg text-destructive">
            Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-3">
            <Button
              variant="danger"
              className="flex-1"
              onClick={handleDeleteAccount}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Account
            </Button>

            <Button
              variant="outline"
              className="flex-1"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            This action cannot be undone
          </p>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="pt-4 border-t border-border">
        <p className="text-xs text-center text-muted-foreground">
          ClariContract v1.0.0 • Last updated: Dec 2025
        </p>
      </div>
    </div>
  );
}
