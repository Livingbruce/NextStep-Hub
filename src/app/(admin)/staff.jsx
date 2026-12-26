import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { supabase } from "../../../libs/supabase";
import { sendEmail } from "../../services/emailServer";
import { staffInviteEmail } from "../../services/emailTemplates";
import { styles } from "../../styles/(admin)/staff";

export default function StaffManagement() {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [whitelistEmail, setWhitelistEmail] = useState("");
  const [whitelistRole, setWhitelistRole] = useState("Counselor");

  const [selectedRoleTab, setSelectedRoleTab] = useState("Counselor");

  /* ---- Fetch staff data without updating component state ---- */

  const fetchStaffData = useCallback(async () => {
    // 1. Fetch whitelisted records
    const { data: whitelist, error: whitelistErr } = await supabase
      .from("staff_whitelist")
      .select("id, email, role");

    if (whitelistErr) {
      throw whitelistErr;
    }

    // 2. Fetch registered staff profiles
    const { data: profiles, error: profilesErr } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, approved, suspended")
      .in("role", ["Counselor", "Admin"]);

    if (profilesErr) {
      throw profilesErr;
    }

    const combined = [];

    // 3. Process registered staff
    profiles?.forEach((profile) => {
      let derivedStatus = "Pending Approval";

      if (profile.suspended) {
        derivedStatus = "Suspended";
      } else if (profile.approved) {
        derivedStatus = "Active";
      }

      combined.push({
        id: profile.id,
        name: profile.full_name || null,
        email: profile.email,
        role: profile.role,
        approved: profile.approved ?? false,
        suspended: profile.suspended ?? false,
        status: derivedStatus,
        hasAccount: true,
      });
    });

    // 4. Process whitelisted staff who have not registered
    whitelist?.forEach((entry) => {
      const isRegistered = profiles?.some(
        (profile) =>
          profile.email?.toLowerCase() === entry.email?.toLowerCase(),
      );

      if (!isRegistered) {
        combined.push({
          id: `wl-${entry.id}`,
          whitelistId: entry.id,
          name: null,
          email: entry.email,
          role: entry.role,
          approved: false,
          suspended: false,
          status: "Pending Signup",
          hasAccount: false,
        });
      }
    });

    return combined;
  }, []);

  /* ---- Refresh staff data after user actions ---- */

  const refreshStaffData = useCallback(async () => {
    setLoading(true);

    try {
      const updatedStaff = await fetchStaffData();
      setStaffList(updatedStaff);
    } catch (error) {
      Alert.alert(
        "Error fetching staff",
        error?.message || "Unable to load staff records.",
      );
    } finally {
      setLoading(false);
    }
  }, [fetchStaffData]);

  /* ---- Initial data load ---- */

  useEffect(() => {
    let active = true;

    fetchStaffData()
      .then((staff) => {
        if (active) {
          setStaffList(staff);
        }
      })
      .catch((error) => {
        if (active) {
          Alert.alert(
            "Error fetching staff",
            error?.message || "Unable to load staff records.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchStaffData]);

  /* ---- Add staff to whitelist ---- */

  const handleAddWhitelist = async () => {
    const cleanEmail = whitelistEmail.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    const emailExists = staffList.some(
      (staff) => staff.email?.toLowerCase() === cleanEmail,
    );

    if (emailExists) {
      Alert.alert(
        "Already Whitelisted",
        "This email address is already in the system.",
      );
      return;
    }

    try {
      const { error } = await supabase.from("staff_whitelist").insert([
        {
          email: cleanEmail,
          role: whitelistRole,
        },
      ]);

      if (error) {
        throw error;
      }

      sendEmail({
        to: cleanEmail,
        ...staffInviteEmail({ role: whitelistRole }),
      });

      setWhitelistEmail("");
      Keyboard.dismiss();

      Alert.alert(
        "Success",
        `${cleanEmail} whitelisted as a ${whitelistRole}.`,
      );

      await refreshStaffData();
    } catch (error) {
      Alert.alert(
        "Error Whitelisting",
        error?.message || "Unable to whitelist this email.",
      );
    }
  };

  /* ---- Approve staff ---- */

  const handleApprove = async (item) => {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          approved: true,
          suspended: false,
        })
        .eq("id", item.id);

      if (error) {
        throw error;
      }

      Alert.alert("Staff Approved", `${item.email} is now Active.`);

      await refreshStaffData();
    } catch (error) {
      Alert.alert(
        "Error Approving",
        error?.message || "Unable to approve this staff member.",
      );
    }
  };

  /* ---- Toggle staff suspension ---- */

  const handleToggleSuspend = async (item) => {
    const newSuspendedState = !item.suspended;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          suspended: newSuspendedState,
        })
        .eq("id", item.id);

      if (error) {
        throw error;
      }

      Alert.alert(
        newSuspendedState ? "Staff Suspended" : "Staff Un-suspended",
        `${item.email} has been ${
          newSuspendedState ? "suspended" : "reactivated"
        }.`,
      );

      await refreshStaffData();
    } catch (error) {
      Alert.alert(
        "Error updating suspension",
        error?.message || "Unable to update staff status.",
      );
    }
  };

  /* ---- Remove staff ---- */

  const handleRemove = (item) => {
    Alert.alert("Remove Staff", `Deactivate ${item.email}?`, [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Deactivate",
        style: "destructive",
        onPress: async () => {
          try {
            if (item.hasAccount) {
              const { error } = await supabase
                .from("profiles")
                .update({
                  approved: false,
                  suspended: true,
                })
                .eq("id", item.id);

              if (error) {
                throw error;
              }
            }

            const { error: whitelistError } = await supabase
              .from("staff_whitelist")
              .delete()
              .eq("email", item.email.toLowerCase());

            if (whitelistError) {
              throw whitelistError;
            }

            await refreshStaffData();
          } catch (error) {
            Alert.alert(
              "Error",
              error?.message || "Unable to remove this staff member.",
            );
          }
        },
      },
    ]);
  };

  /* ---- Filter staff by selected role ---- */

  const filteredStaff = staffList.filter(
    (staff) => staff.role?.toLowerCase() === selectedRoleTab.toLowerCase(),
  );

  /* ---- Staff card ---- */

  const renderStaffCard = ({ item }) => {
    const isPendingSignup = !item.hasAccount;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {item.name
                ? item.name.charAt(0).toUpperCase()
                : item.email?.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.userInfo}>
            {item.name && <Text style={styles.userName}>{item.name}</Text>}

            <Text
              style={[
                styles.userEmail,
                !item.name && {
                  fontSize: 15,
                  fontWeight: "600",
                },
              ]}
            >
              {item.email}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              item.status === "Active"
                ? styles.activeBadge
                : item.status === "Suspended"
                  ? styles.suspendedBadge
                  : styles.pendingBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                item.status === "Active"
                  ? styles.activeStatusText
                  : item.status === "Suspended"
                    ? styles.suspendedStatusText
                    : styles.pendingStatusText,
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}

        <View style={styles.actionRow}>
          {!isPendingSignup && !item.approved && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.approveBtn]}
              onPress={() => handleApprove(item)}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={16}
                color="#059669"
              />

              <Text style={styles.approveBtnText}>Approve</Text>
            </TouchableOpacity>
          )}

          {!isPendingSignup && item.approved && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.suspendBtn]}
              onPress={() => handleToggleSuspend(item)}
            >
              <Ionicons
                name={
                  item.suspended
                    ? "play-circle-outline"
                    : "pause-circle-outline"
                }
                size={16}
                color="#D97706"
              />

              <Text style={styles.suspendBtnText}>
                {item.suspended ? "Unsuspend" : "Suspend"}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionBtn, styles.removeBtn]}
            onPress={() => handleRemove(item)}
          >
            <Ionicons name="trash-outline" size={16} color="#DC2626" />

            <Text style={styles.removeBtnText}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  /* ---- List header ---- */

  const listHeader = (
    <View>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Staff Management</Text>

        <Text style={styles.headerSubtitle}>
          Whitelist new staff and manage Counselor &amp; Admin permissions
        </Text>
      </View>

      {/* Whitelist section */}

      <View style={styles.whitelistSection}>
        <Text style={styles.sectionHeader}>Pre-Approve / Whitelist Staff</Text>

        <View style={styles.whitelistCard}>
          <Text style={styles.inputLabel}>Staff Email Address</Text>

          <TextInput
            style={styles.emailInput}
            placeholder="e.g. staff.member@nextstep.org"
            placeholderTextColor="#94A3B8"
            value={whitelistEmail}
            onChangeText={setWhitelistEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.inputLabel}>Assign Role</Text>

          <View style={styles.rolePickerRow}>
            <TouchableOpacity
              style={[
                styles.roleChip,
                whitelistRole === "Counselor" && styles.activeRoleChip,
              ]}
              onPress={() => setWhitelistRole("Counselor")}
            >
              <Ionicons
                name="people"
                size={16}
                color={whitelistRole === "Counselor" ? "#FFFFFF" : "#64748B"}
              />

              <Text
                style={[
                  styles.roleChipText,
                  whitelistRole === "Counselor" && styles.activeRoleChipText,
                ]}
              >
                Counselor App
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.roleChip,
                whitelistRole === "Admin" && styles.activeRoleChip,
              ]}
              onPress={() => setWhitelistRole("Admin")}
            >
              <Ionicons
                name="shield-checkmark"
                size={16}
                color={whitelistRole === "Admin" ? "#FFFFFF" : "#64748B"}
              />

              <Text
                style={[
                  styles.roleChipText,
                  whitelistRole === "Admin" && styles.activeRoleChipText,
                ]}
              >
                Admin App
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.whitelistBtn}
            onPress={handleAddWhitelist}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />

            <Text style={styles.whitelistBtnText}>Whitelist Email</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Staff directory */}

      <View style={styles.staffListHeader}>
        <Text style={styles.sectionHeader}>Staff Directory</Text>

        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[
              styles.tabItem,
              selectedRoleTab === "Counselor" && styles.activeTabItem,
            ]}
            onPress={() => setSelectedRoleTab("Counselor")}
          >
            <Text
              style={[
                styles.tabText,
                selectedRoleTab === "Counselor" && styles.activeTabText,
              ]}
            >
              Counselors (
              {staffList.filter((staff) => staff.role === "Counselor").length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabItem,
              selectedRoleTab === "Admin" && styles.activeTabItem,
            ]}
            onPress={() => setSelectedRoleTab("Admin")}
          >
            <Text
              style={[
                styles.tabText,
                selectedRoleTab === "Admin" && styles.activeTabText,
              ]}
            >
              Admins (
              {staffList.filter((staff) => staff.role === "Admin").length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading && (
        <ActivityIndicator
          size="large"
          color="#0284C7"
          style={{ marginTop: 20 }}
        />
      )}
    </View>
  );

  /* ---- Screen ---- */

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={loading ? [] : filteredStaff}
        keyExtractor={(item) => item.id}
        renderItem={renderStaffCard}
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="people-circle-outline"
                size={48}
                color="#CBD5E1"
              />

              <Text style={styles.emptyText}>no staff added</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}
