import React, { useState, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { customerApi } from "../utils/axiosInstance";
import Footer from "../components/Footer";
import {
  FiUploadCloud,
  FiClock,
  FiMessageSquare,
  FiCheckCircle,
  FiPackage,
} from "react-icons/fi";
import { Menu, X } from "lucide-react";
import BASE_URL from "../Config";

interface FormErrors {
  query: string;
  documentId: string;
  userEmail?: string;
  askOxyOffer?: string;
}

interface LocationState {
  orderId?: string;
  orderNewId?: string;
  fromOrdersPage?: boolean;

  // 👇 NEW
  fromTicketHistory?: boolean;
  askOxyOffer?: string;
  subCategory?: string | null;
  source?: string | null;
}

const RADHAKRISHNA_TOPICS = [
  { value: "JOBS", label: "Jobs" },
  { value: "LOANS", label: "Loans" },
  { value: "GOLD", label: "Gold" },
  { value: "REAL_ESTATE", label: "Real Estate" },
  { value: "OTHER", label: "Other" },
] as const;

const isValidRadhaTopic = (value: unknown) =>
  RADHAKRISHNA_TOPICS.some((topic) => topic.value === value);

const CustomAlert: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-semibold mb-2">Complete Your Profile</h3>
        <p className="text-gray-600 mb-6">
          Please complete your profile before proceeding. Ensure your first name
          is entered.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Go to Profile
          </button>
        </div>
      </div>
    </div>
  );
};

const WriteToUs: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const entryParams = new URLSearchParams(location.search);
  const fromRadhakrishnaSite = entryParams.get("source") === "tvradhakrishna";
  const isNewRadhaInquiry = !id && fromRadhakrishnaSite &&
    !(location.state as LocationState | null)?.fromOrdersPage;

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [cartCount, setCartCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errors, setErrors] = useState<FormErrors>({
    query: "",
    documentId: "",
    askOxyOffer: "",
  });
  const [showProfileAlert, setShowProfileAlert] = useState(false);
  const [showOrderInfo, setShowOrderInfo] = useState(false);
  const [orderInfo, setOrderInfo] = useState({ orderId: "", orderNewId: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [askOxyOffer, setAskOxyOffer] = useState<string>(
    isNewRadhaInquiry ? "TVRADHA" : "",
  );
  const [subCategory, setSubCategory] = useState<string>("");
  const [ticketSource, setTicketSource] = useState<string | null>(null);
  const [existingQueryLoaded, setExistingQueryLoaded] = useState(!id);
  const isRadhaInquiry = isNewRadhaInquiry || (!!id && askOxyOffer === "TVRADHA");

  const historyUrl = (offer: string, topic: string) => {
    const params = new URLSearchParams();
    if (offer) params.set("offer", offer);
    if (offer === "TVRADHA" && isValidRadhaTopic(topic)) {
      params.set("subCategory", topic);
    }
    if (fromRadhakrishnaSite && offer === "TVRADHA") {
      params.set("source", "tvradhakrishna");
    }
    return "/main/tickethistory" + (params.toString() ? "?" + params.toString() : "");
  };

  const [profileComplete, setProfileComplete] = useState(true);

  const [formData, setFormData] = useState({
    query: "",
    documentName: "",
    documentId: "",
    userEmail: "",
    userFirstName: "",
    whatsappNumber: "",
  });

  useEffect(() => {
    fetchProfileData();
    handleLocationState();
    fetchCartCount();

    if (id) {
      fetchExistingQuery();
    }
  }, [id, location]);

  const fetchProfileData = async () => {
    try {
      setIsLoading(true);
      const customerId = localStorage.getItem("userId");

      const response = await customerApi.get(
        `${BASE_URL}/user-service/customerProfileDetails`,
        { params: { customerId } },
      );

      const data = response.data;

      // Update form data with profile information
      setFormData((prevData) => ({
        ...prevData,
        userFirstName: data.firstName || "",
        userEmail: data.email || "",
        whatsappNumber: data.whatsappNumber || "",
      }));

      // Check if profile is complete
      const isComplete = Boolean(data.firstName && data.firstName.trim());
      setProfileComplete(isComplete);

      // If profile is incomplete, show the alert immediately
      if (!isComplete) {
        setShowProfileAlert(true);
      }
    } catch (error) {
      console.error("Error fetching profile data", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocationState = () => {
    const locationState = (location.state as LocationState) || {};
    const fromOrdersPage = locationState.fromOrdersPage === true;
    const fromTicketHistory = locationState.fromTicketHistory === true;
    const queryType = new URLSearchParams(location.search).get("type");

    const requestedOffer = queryType || locationState.askOxyOffer || "";
    setSubCategory(id && isValidRadhaTopic(locationState.subCategory)
      ? locationState.subCategory || "" : "");
    setTicketSource(id ? locationState.source || null :
      isNewRadhaInquiry ? "tvradhakrishna.com" : "askoxy.ai");
    if (isNewRadhaInquiry) {
      setAskOxyOffer("TVRADHA");
    } else if (!id && requestedOffer === "TVRADHA") {
      setAskOxyOffer("");
    } else {
      setAskOxyOffer(requestedOffer);
    }
    if (!fromOrdersPage) {
      localStorage.removeItem("selectedOrderId");
      localStorage.removeItem("selectedOrderNewId");
      setShowOrderInfo(false);
      setOrderInfo({ orderId: "", orderNewId: "" });

      if (!id) {
        setFormData((prev) => ({
          ...prev,
          query: "",
          documentName: "",
          documentId: "",
        }));
      }
    } else {
      const orderId =
        locationState.orderId || localStorage.getItem("selectedOrderId") || "";
      const orderNewId =
        locationState.orderNewId ||
        localStorage.getItem("selectedOrderNewId") ||
        "";

      if (orderId) localStorage.setItem("selectedOrderId", orderId);
      if (orderNewId) localStorage.setItem("selectedOrderNewId", orderNewId);

      setOrderInfo({ orderId, orderNewId });
      setShowOrderInfo(Boolean(orderId || orderNewId));

      const orderReferenceId = orderNewId || orderId;
      if (orderReferenceId) {
        const orderReference = `Regarding Order #${orderReferenceId}`;

        setFormData((prev) => {
          if (prev.query.startsWith(orderReference)) {
            return prev;
          }
          return {
            ...prev,
            query: orderReference + "\n\n" + (prev.query || ""),
          };
        });
      }
    }
  };

  const fetchCartCount = () => {
    const storedCartCount = localStorage.getItem("cartCount");
    setCartCount(storedCartCount ? parseInt(storedCartCount) : 0);
  };

  const fetchExistingQuery = async () => {
    if (!id) return;
    setExistingQueryLoaded(false);
    try {
      const response = await customerApi.get(
        `${BASE_URL}/user-service/write/getQuery/${id}`,
      );
      if (!response.data) throw new Error("Ticket details not found");
      if (response.data) {
        setFormData((prev) => ({
          ...prev,
          query: response.data.query || "",
        }));
        if (response.data.askOxyOfers) {
          setAskOxyOffer(response.data.askOxyOfers);
        }
        // The stored ticket, not the current URL/filter, owns the metadata.
        setSubCategory(response.data.subCategory || "");
        setTicketSource(response.data.source || null);
        setExistingQueryLoaded(true);
      }
    } catch (error) {
      console.error("Error fetching query:", error);
      showNotification("Failed to load ticket details. Please reload and try again.", "error");
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {
      query: "",
      documentId: "",
      askOxyOffer: "",
    };
    let isValid = true;

    // Check if profile is complete first
    if (!profileComplete) {
      setShowProfileAlert(true);
      return false;
    }

    if (isNewRadhaInquiry && !isValidRadhaTopic(subCategory)) {
      newErrors.askOxyOffer = "Please select an inquiry type";
      isValid = false;
    } else if (!isNewRadhaInquiry &&
      (!askOxyOffer || !askOxyOffer.trim() || (!id && askOxyOffer === "TVRADHA"))) {
      newErrors.askOxyOffer = "Please select what your query is regarding";
      isValid = false;
    }

    if (!formData.query.trim()) {
      newErrors.query = "Query is required";
      isValid = false;
    }

    if (!formData.userEmail.trim()) {
      newErrors.userEmail = "Email is required";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;

    // Prevent changing userFirstName if profile is complete
    if (name === "userFirstName" && profileComplete) {
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleFileupload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const formData = new FormData();
    console.log("Selected file:", file);
    formData.append("file", file);
    formData.append("fileType", "kyc");
    formData.append("projectType", "ASKOXY");
    const storedUserId = localStorage.getItem("userId") || "";

    try {
      const response = await customerApi.post(
        `${BASE_URL}/user-service/write/uploadQueryScreenShot?userId=${storedUserId}`,
        formData,
        {
          headers: { "Content-Type": undefined },
          onUploadProgress: (progressEvent) => {
            const progress = Math.round(
              (progressEvent.loaded * 100) / (progressEvent.total || 100),
            );
            setUploadProgress(progress);
          },
        },
      );

      // Track file upload
      if (typeof window !== "undefined" && window.gtag) {
        window.gtag("event", "file_upload", {
          file_type: file.type,
          file_size: file.size,
          file_name: file.name,
          content_type: "support_attachment",
        });
      }

      setFormData((prev) => ({
        ...prev,
        documentName: response.data.documentName,
        documentId: response.data.id,
      }));
      setErrors((prev) => ({ ...prev, documentId: "" }));
      showNotification("File uploaded successfully!", "success");
    } catch (error) {
      console.error("Error uploading file", error);
      showNotification("Failed to upload file. Please try again.", "error");
    } finally {
      setUploadProgress(0);
    }
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (id && !existingQueryLoaded) return;
    if (!validateForm()) return;

    setIsSubmitting(true);

    const orderId = showOrderInfo ? orderInfo.orderId : "";
    const orderNewId = showOrderInfo ? orderInfo.orderNewId : "";
    const orderReferenceId = orderNewId || orderId;

    let finalQuery = formData.query.trim();

    if (orderReferenceId) {
      const orderReference = `Regarding Order #${orderReferenceId}`;
      if (!finalQuery.startsWith(orderReference)) {
        finalQuery = orderReference + "\n\n" + finalQuery;
      }
    }

    const storedUserId = localStorage.getItem("userId") || "";

    const data = {
      adminDocumentId: "",
      askOxyOfers: isNewRadhaInquiry ? "TVRADHA" : askOxyOffer,
      // Record the source for new inquiries and preserve stored metadata on updates.
      ...(isNewRadhaInquiry
        ? { subCategory, source: "tvradhakrishna.com" }
        : id
          ? { ...(subCategory ? { subCategory } : {}), ...(ticketSource ? { source: ticketSource } : {}) }
          : { subCategory: null, source: "askoxy.ai" }),

      comments: finalQuery,
      email: formData.userEmail,
      id: id || "",
      mobileNumber: formData.whatsappNumber,
      projectType: "ASKOXY",
      query: finalQuery,
      queryStatus: "PENDING",
      resolvedBy: id ? "user" : "",
      resolvedOn: "",
      status: "",
      userDocumentId: formData.documentId || "",
      userId: storedUserId,
      orderId: orderId || undefined,
      orderNewId: orderNewId || undefined,
    };

    try {
      await customerApi.post(BASE_URL + "/user-service/write/saveData", data);

      // Track query submission
      if (typeof window !== "undefined" && window.gtag) {
        window.gtag("event", "submit_support_query", {
          has_attachment: !!formData.documentId,
          related_to_order: showOrderInfo,
          query_length: finalQuery.length,
        });
      }
      const submittedOffer = isNewRadhaInquiry ? "TVRADHA" : askOxyOffer;
      const submittedSubCategory = submittedOffer === "TVRADHA" ? subCategory : "";
      setFormData({
        query: "",
        documentName: "",
        documentId: "",
        userEmail: formData.userEmail,
        userFirstName: formData.userFirstName,
        whatsappNumber: formData.whatsappNumber,
      });
      setAskOxyOffer("");
      setSubCategory("");
      showNotification("Query submitted successfully!", "success");

      localStorage.removeItem("selectedOrderId");
      localStorage.removeItem("selectedOrderNewId");

      navigate(
        historyUrl(submittedOffer, submittedSubCategory),
        {
          state: {
            askOxyOffer: submittedOffer,
            askOxyOffersFilter: submittedOffer,
            subCategory: submittedSubCategory,
          },
        }
      );
    } catch (error) {
      console.error("Error submitting query", error);
      showNotification("Failed to submit query. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const showNotification = (message: string, type: "success" | "error") => {
    const notificationElement = document.createElement("div");
    notificationElement.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg ${
      type === "success" ? "bg-green-500" : "bg-red-500"
    } text-white transform transition-transform duration-300 ease-in-out`;
    notificationElement.textContent = message;
    document.body.appendChild(notificationElement);
    setTimeout(() => {
      notificationElement.remove();
    }, 3000);
  };

  const handleProfileAlertConfirm = () => {
    setShowProfileAlert(false);
    navigate("/main/profile");
  };

  return (
    <div className="flex flex-col min-h-screen">
      <CustomAlert
        isOpen={showProfileAlert}
        onClose={() => setShowProfileAlert(false)}
        onConfirm={handleProfileAlertConfirm}
      />

      <div className="bg-white rounded-xl shadow-sm flex flex-col lg:flex-row gap-6">
        <main className="flex-1 p-4 lg:p-6">
          <div className="p-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-purple-400">
                  {isRadhaInquiry ? "Write to Radhakrishna" : "Write to us"}
                </h2>
                <div className="text-gray-600 text-sm">
                  <p>
                    <strong>Note:</strong> Our support team will get back to you
                    within 24 hours.
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  navigate(
                    historyUrl(isNewRadhaInquiry ? "TVRADHA" : askOxyOffer, subCategory),
                    {
                      state: {
                        askOxyOffer,
                        askOxyOffersFilter: isNewRadhaInquiry ? "TVRADHA" : askOxyOffer,
                        subCategory,
                      },
                    }
                  )
                }
                className="group flex items-center gap-2 bg-purple-50 text-purple-700 px-6 py-3 rounded-half hover:bg-purple-100 transition-all duration-300 shadow-md hover:shadow-lg"
              >
                <FiMessageSquare className="w-5 h-5" />
                <span>View Ticket History</span>
              </button>
            </div>

            {showOrderInfo && (orderInfo.orderNewId || orderInfo.orderId) && (
              <div className="mb-8 bg-purple-50 rounded-xl p-4 border border-purple-100">
                <div className="flex items-center gap-3">
                  <FiPackage className="text-purple-600 w-6 h-6" />
                  <div>
                    <h3 className="font-semibold text-purple-900">
                      {orderInfo.orderNewId
                        ? `Order #${orderInfo.orderNewId}`
                        : `Order ${orderInfo.orderId}`}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Your query will be linked to this order
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    name="userFirstName"
                    value={formData.userFirstName}
                    onChange={handleInputChange}
                    placeholder="Enter your first name"
                    className={`w-full px-4 py-3 rounded-lg border ${
                      !formData.userFirstName
                        ? "border-red-500"
                        : "border-gray-200"
                    } ${profileComplete ? "bg-gray-100" : "bg-gray-50"}`}
                    readOnly={profileComplete}
                  />
                  {!formData.userFirstName && (
                    <p className="text-sm text-red-500">
                      First name is required
                    </p>
                  )}
                  {!profileComplete && (
                    <p className="text-sm text-blue-600">
                      <button
                        type="button"
                        onClick={handleProfileAlertConfirm}
                        className="underline hover:text-blue-800"
                      >
                        Complete your profile
                      </button>
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="userEmail"
                    value={formData.userEmail}
                    onChange={handleInputChange}
                    placeholder="Enter your email address"
                    className={`w-full px-4 py-3 rounded-lg border ${
                      !formData.userEmail ? "border-red-500" : "border-gray-200"
                    } bg-gray-50`}
                  />
                  {!formData.userEmail && (
                    <p className="text-sm text-red-500">Email is required</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={formData.whatsappNumber}
                    placeholder="Enter your phone number"
                    readOnly
                    className="w-full px-4 py-3 rounded-lg border border-gray-200 bg-gray-100"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="askOxyOffer"
                    className="text-sm font-bold text-black"
                  >
                    {isRadhaInquiry ? "Write to Radhakrishna *" : "Query Regarding *"}
                  </label>
                  <div className="relative">
                    {isRadhaInquiry ? (
                      <select
                        id="askOxyOffer"
                        name="subCategory"
                        value={subCategory}
                        onChange={(e) => {
                          setSubCategory(e.target.value);
                          setErrors((prev) => ({ ...prev, askOxyOffer: "" }));
                        }}
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all bg-gray-50 cursor-pointer ${!subCategory ? "text-gray-400 font-medium" : "text-black font-bold"} ${errors.askOxyOffer ? "border-red-500" : "border-gray-200"}`}
                        required={isNewRadhaInquiry}
                        disabled={!!id}
                      >
                        <option value="" disabled className="text-gray-400 font-normal">
                          {id ? "Subcategory not recorded" : "Select query type..."}
                        </option>
                        {RADHAKRISHNA_TOPICS.map((topic) => (
                          <option
                            key={topic.value}
                            value={topic.value}
                            className="text-black font-bold"
                          >
                            Write to Radhakrishna - {topic.label}
                          </option>
                        ))}
                        {!!id && subCategory && !isValidRadhaTopic(subCategory) && (
                          <option value={subCategory} className="text-black font-bold">
                            {subCategory}
                          </option>
                        )}
                      </select>
                    ) : (
                      <select
                        id="askOxyOffer"
                        name="askOxyOffer"
                        value={askOxyOffer}
                        onChange={(e) => {
                          const selectedQueryType = e.target.value;
                          setAskOxyOffer(selectedQueryType);
                          if (errors.askOxyOffer) {
                            setErrors((prev) => ({ ...prev, askOxyOffer: "" }));
                          }

                          const searchParams = new URLSearchParams(location.search);
                          if (searchParams.has("type")) {
                            searchParams.delete("type");
                            navigate(
                              {
                                pathname: location.pathname,
                                search: searchParams.toString()
                                  ? `?${searchParams.toString()}`
                                  : "",
                                hash: location.hash,
                              },
                              {
                                replace: true,
                                state: {
                                  ...((location.state as LocationState) || {}),
                                  askOxyOffer: selectedQueryType,
                                },
                              },
                            );
                          }
                        }}
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all bg-gray-50 cursor-pointer ${
                          !askOxyOffer ? "text-gray-400 font-medium" : "text-black font-bold"
                        } ${
                          errors.askOxyOffer
                            ? "border-red-500"
                            : "border-gray-200"
                        }`}
                        required
                      >
                        <option value="" disabled className="text-gray-400 font-normal">
                          Select query type...
                        </option>
                        <option value="FREESAMPLE" className="text-black font-bold">
                          Rice Inquiries
                        </option>
                        <option value="SERVICES" className="text-black font-bold">
                          Service Inquiries
                        </option>
                        <option value="BLOGS" className="text-black font-bold">
                          Blog Inquiries
                        </option>
                        <option value="WEAREHIRING" className="text-black font-bold">
                          Job Inquiries
                        </option>
                        <option value="JOURNEYS" className="text-black font-bold">
                          League journeys Inquiries
                        </option>
                        {askOxyOffer &&
                          ![
                            "FREESAMPLE",
                            "SERVICES",
                            "BLOGS",
                          "WEAREHIRING",
                            "TVRADHA",
                            "JOURNEYS"
                          ].includes(askOxyOffer) && (
                            <option value={askOxyOffer} className="text-black font-bold">
                              {askOxyOffer}
                            </option>
                          )}
                      </select>
                    )}
                  </div>
                  {errors.askOxyOffer && (
                    <p className="text-sm text-red-500">{errors.askOxyOffer}</p>
                  )}
                </div>

                {id === undefined && (
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">
                      Attachment (Optional)
                    </label>
                    <div className="relative">
                      <label className="w-full flex flex-col items-center justify-center h-24 px-4 py-4 bg-purple-50 text-purple-600 rounded-lg border-2 border-purple-100 border-dashed cursor-pointer hover:bg-purple-100 transition-all duration-300">
                        <FiUploadCloud className="w-10 h-10 mb-2" />
                        <span className="text-sm font-medium">
                          Click to upload file
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={handleFileupload}
                        />
                      </label>

                      {uploadProgress > 0 && (
                        <div className="absolute bottom-0 left-0 w-full h-1 bg-purple-100">
                          <div
                            className="h-full bg-purple-600 transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      )}

                      {formData.documentName && (
                        <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
                          <FiCheckCircle className="w-4 h-4" />
                          <span className="truncate">
                            {formData.documentName}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="query"
                  className="text-sm font-semibold text-gray-700"
                >
                  Your Query *
                </label>
                <textarea
                  id="query"
                  rows={6}
                  name="query"
                  value={formData.query}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none ${
                    errors.query ? "border-red-500" : "border-gray-200"
                  }`}
                  placeholder="Please describe your query in detail..."
                />

                {errors.query && (
                  <p className="text-sm text-red-500">{errors.query}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !profileComplete || (!!id && !existingQueryLoaded)}
                className={`
                    mx-auto
                    block
                    w-full sm:w-3/4 md:w-1/2 lg:w-1/4
                    bg-gradient-to-r from-purple-600 to-purple-400
                    text-white
                    py-3 sm:py-4
                    px-4
                    rounded-lg
                    hover:from-purple-700 hover:to-purple-500
                    transition-all duration-300
                    shadow-md hover:shadow-lg
                    transform hover:-translate-y-1
                    ${
                      isSubmitting || !profileComplete || (!!id && !existingQueryLoaded)
                        ? "opacity-75 cursor-not-allowed"
                        : ""
                    }
                  `}
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4 sm:h-5 sm:w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Submitting...
                  </span>
                ) : (
                  "Submit Query"
                )}
              </button>
            </form>
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default WriteToUs;
