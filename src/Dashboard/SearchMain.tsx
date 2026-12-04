// SearchMain.tsx
import React, { useContext, useState, useEffect, useMemo, useRef } from "react";

import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Row,
  Col,
  Card,
  Image,
  Typography,
  Spin,
  Empty,
  Badge,
  Tag,
  Button,
  Space,
  Divider,
  Alert,
} from "antd";
import { ArrowLeft, Loader2, Home, ChevronRight } from "lucide-react";
import BASE_URL, { resolveAskoxyUrl } from "../Config";
import axios from "axios";
import { message } from "antd";
import "./SearchMain.css";

import Footer from "../components/Footer";
import { CartContext } from "../until/CartContext";
import { MinusOutlined, PlusOutlined } from "@ant-design/icons";
import customerApi from "../utils/axiosInstances";
import { SilverOfferTooltip, isSilverProduct } from "../components/SilverOfferTooltip";

const { Title, Text, Paragraph } = Typography;

// Interfaces
interface Agent {
  agentId: string;
  assistantId: string;
  name: string;
  description: string;
  instructions: string | null;
  status: string;
  profileImagePath: string;
  imageUrl: string;
  activeStatus: boolean;
}

interface Product {
  itemName: string;
  itemMrp: number;
  units: any;
  itemImage: string;
  weight: number;
  saveAmount: number;
  itemId: string;
  itemDescription: string;
  savePercentage: number | null;
  itemPrice: number;
  bmvCoins: number;
  quantity: number | null;
  barcodeValue: any;
  categoryName?: string;
  categoryType?: string;
}

interface Category {
  categoryLogo: string;
  itemsResponseDtoList: Product[];
  categoryName: string;
}

interface ApiResponse {
  agents: Agent[];
  items: Category[];
  empty: boolean;
}
interface VoiceSearchResponse {
  transcript?: string;
  keyword?: string;
  products?: Category[];
}

interface CartItem {
  itemId: string;
  cartId: string;
  cartQuantity: number;
  status: string;
}

const SearchMain: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("CartDisplay must be used within a CartProvider");
  }

  const { setCount } = context;
  const query = searchParams.get("q") || "";
  const voicePayload = location.state?.voiceSearchData as
    | VoiceSearchResponse
    | undefined;
  const voiceSearchPending = Boolean(location.state?.voiceSearchPending);
  const isVoiceSearchMode = voicePayload !== undefined;
  const [data, setData] = useState<ApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  // ✅ store refs for each category section
  const categoryRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const productsTopRef = useRef<HTMLDivElement | null>(null);
  const [cartItems, setCartItems] = useState<Record<string, number>>({});
  const [cartData, setCartData] = useState<CartItem[]>([]);
  const [loadingItems, setLoadingItems] = useState<{
    items: { [key: string]: boolean };
  }>({
    items: {},
  });

  const customerId = localStorage.getItem("userId");
  const token = localStorage.getItem("accessToken");
  const MIN_SEARCH_LENGTH = 3;
  // ✅ Helpers: hide empty / null / undefined / 0.0 values from UI
  const isValidText = (v: any) => {
    if (v === null || v === undefined) return false;
    const s = String(v).trim();
    if (!s) return false;
    const lower = s.toLowerCase();
    if (
      lower === "null" ||
      lower === "undefined" ||
      lower === "na" ||
      lower === "n/a"
    )
      return false;
    return true;
  };

  const isValidNumber = (v: any) => {
    if (v === null || v === undefined) return false;
    const n = Number(v);
    if (!Number.isFinite(n)) return false;
    return n > 0; // ✅ 0.0 / 0 will be treated as invalid (not displayed)
  };

  const isValidImageUrl = (url: any) => {
    if (!isValidText(url)) return false;
    const s = String(url).trim();
    if (s.includes("placehold") || s.includes("placeholder")) return false;
    return true;
  };
  useEffect(() => {
    const trimmedQuery = query.trim();
    if (isVoiceSearchMode) {
      setData({
        agents: [],
        items: voicePayload?.products || [],
        empty: (voicePayload?.products || []).length === 0,
      });
      setError(null);
      return;
    }
    if (trimmedQuery && trimmedQuery.length >= MIN_SEARCH_LENGTH) {
      fetchSearchData(trimmedQuery);
    } else {
      setData(null);
      setError("Search query too short (min 3 characters)");
    }
  }, [query, searchParams, voicePayload, isVoiceSearchMode]);
  // Helper function to sort products: higher quantity first, then alphabetically by name
  const sortItemsByQuantityAndName = (items: Product[]): Product[] => {
    return [...items].sort((a, b) => {
      const quantityA = Number(a.quantity ?? -1);
      const quantityB = Number(b.quantity ?? -1);
      // Primary sort: quantity descending when available
      if (quantityA !== quantityB) {
        return quantityB - quantityA;
      }
      // Secondary sort: itemName ascending (alphabetical)
      return a.itemName.localeCompare(b.itemName);
    });
  };
  const handleCategorySelect = (categoryName: string | null) => {
    setSelectedCategory(categoryName);

    if (!productsTopRef.current) return;

    const yOffset = -90; // adjust if needed
    const y =
      productsTopRef.current.getBoundingClientRect().top +
      window.pageYOffset +
      yOffset;

    window.scrollTo({
      top: y,
      behavior: "smooth",
    });
  };

  const fetchSearchData = async (q: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await customerApi.get<ApiResponse>(
        `${BASE_URL}/product-service/dynamicSearch`,
        {
          params: { q },
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      setData(response.data);
      const firstValid = (response.data?.items || []).find((cat) => {
        const hasValidName = isValidText(cat.categoryName);
        const list = Array.isArray(cat.itemsResponseDtoList)
          ? cat.itemsResponseDtoList
          : [];
        const hasValidItems = list.some(
          (p) => isValidNumber(p.itemPrice) && isValidNumber(p.itemMrp),
        );
        return hasValidName && hasValidItems;
      });
      setSelectedCategory(null);
    } catch (err) {
      console.error("Error fetching search data:", err);
      setError("Failed to fetch search results. Please try again.");
      setData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const fetchCartData = async () => {
      if (!customerId || !token) return;
      try {
        const response = await customerApi.get(
          `${BASE_URL}/cart-service/cart/userCartInfo?customerId=${customerId}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (response.data.customerCartResponseList) {
          const cartItemsMap = response.data.customerCartResponseList.reduce(
            (acc: Record<string, number>, item: CartItem) => {
              if (item.status !== "FREE") {
                acc[item.itemId] =
                  (acc[item.itemId] || 0) + (item.cartQuantity || 0);
              }
              return acc;
            },
            {},
          );
          setCartItems(cartItemsMap);
          setCartData(response.data.customerCartResponseList);
        } else {
          setCartItems({});
          setCartData([]);
        }
      } catch (error) {
        console.error("Error fetching cart items:", error);
      }
    };
    fetchCartData();
  }, [customerId, token]);

  const calculateDiscount = (mrp: number, price: number) => {
    if (mrp === 0) return 0;
    return Math.round(((mrp - price) / mrp) * 100);
  };

  const handleBack = () => {
    // Clear the search query and navigate to home
    navigate("/main/dashboard/home", {
      replace: true,
      state: { clearSearch: true },
    });
  };

  const handleAddToCart = async (item: Product) => {
    if (!token || !customerId) {
      message.warning("Please login to add items to the cart.");
      setTimeout(() => navigate("/whatsapplogin"), 2000);
      return;
    }

    setLoadingItems((prev) => ({
      ...prev,
      items: { ...prev.items, [item.itemId]: true },
    }));

    try {
      await customerApi.post(
        `${BASE_URL}/cart-service/cart/addAndIncrementCart`,
        { customerId, itemId: item.itemId, quantity: 1 },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      message.success("Item added to cart successfully.");

      const response = await customerApi.get(
        `${BASE_URL}/cart-service/cart/userCartInfo?customerId=${customerId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const cartItemsMap = response.data.customerCartResponseList.reduce(
        (acc: Record<string, number>, cartItem: CartItem) => {
          if (cartItem.status !== "FREE") {
            acc[cartItem.itemId] =
              (acc[cartItem.itemId] || 0) + (cartItem.cartQuantity || 0);
          }
          return acc;
        },
        {},
      );
      setCartItems(cartItemsMap);
      setCartData(response.data.customerCartResponseList);
      setCount(
        (Object.values(cartItemsMap) as number[]).reduce(
          (acc, quantity) => acc + quantity,
          0,
        ),
      );
    } catch (error) {
      console.error("Error adding to cart:", error);
      message.error("Error adding to cart.");
    } finally {
      setLoadingItems((prev) => ({
        ...prev,
        items: { ...prev.items, [item.itemId]: false },
      }));
    }
  };

  const handleBuyNow = async (item: Product) => {
    if (!token || !customerId) {
      message.warning("Please login to proceed.");
      setTimeout(() => navigate("/whatsapplogin"), 1500);
      return;
    }

    try {
      setLoadingItems((prev) => ({
        ...prev,
        items: { ...prev.items, [item.itemId]: true },
      }));

      await customerApi.post(
        `${BASE_URL}/cart-service/cart/addAndIncrementCart`,
        { customerId, itemId: item.itemId, quantity: 1 },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      const response = await customerApi.get(
        `${BASE_URL}/cart-service/cart/userCartInfo?customerId=${customerId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (response.data?.customerCartResponseList) {
        const cartItemsMap = response.data.customerCartResponseList.reduce(
          (acc: Record<string, number>, cartItem: CartItem) => {
            if (cartItem.status !== "FREE") {
              acc[cartItem.itemId] =
                (acc[cartItem.itemId] || 0) + (cartItem.cartQuantity || 0);
            }
            return acc;
          },
          {},
        );
        setCartItems(cartItemsMap);
        setCartData(response.data.customerCartResponseList);
        setCount(
          (Object.values(cartItemsMap) as number[]).reduce(
            (acc, quantity) => acc + quantity,
            0,
          ),
        );
      }

      navigate("/main/checkout");
    } catch (error) {
      console.error("Error during Buy Now:", error);
      message.error("Failed to process Buy Now. Please try again.");
    } finally {
      setLoadingItems((prev) => ({
        ...prev,
        items: { ...prev.items, [item.itemId]: false },
      }));
    }
  };

  const handleQuantityChange = async (item: Product, increment: boolean) => {
    if (!token || !customerId) return;
    if (cartItems[item.itemId] === item.quantity && increment) {
      message.warning("Sorry, Maximum quantity reached.");
      return;
    }

    setLoadingItems((prev) => ({
      ...prev,
      items: { ...prev.items, [item.itemId]: true },
    }));

    try {
      const endpoint = increment
        ? `${BASE_URL}/cart-service/cart/addAndIncrementCart`
        : `${BASE_URL}/cart-service/cart/minusCartItem`;
      const method = increment ? "post" : "patch";

      if (!increment && cartItems[item.itemId] <= 1) {
        const targetCartId = cartData.find(
          (cart) => cart.itemId === item.itemId,
        )?.cartId;
        if (targetCartId) {
          await customerApi.delete(`${BASE_URL}/cart-service/cart/remove`, {
            data: { id: targetCartId },
            headers: { Authorization: `Bearer ${token}` },
          });
          message.success("Item removed from cart successfully.");
        }
      } else {
        await customerApi[method](
          endpoint,
          { customerId, itemId: item.itemId },
          { headers: { Authorization: `Bearer ${token}` } },
        );
      }

      const response = await customerApi.get(
        `${BASE_URL}/cart-service/cart/userCartInfo?customerId=${customerId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const cartItemsMap = response.data.customerCartResponseList.reduce(
        (acc: Record<string, number>, cartItem: CartItem) => {
          if (cartItem.status !== "FREE") {
            acc[cartItem.itemId] =
              (acc[cartItem.itemId] || 0) + (cartItem.cartQuantity || 0);
          }
          return acc;
        },
        {},
      );
      setCartItems(cartItemsMap);
      setCartData(response.data.customerCartResponseList);
      setCount(
        (Object.values(cartItemsMap) as number[]).reduce(
          (acc, quantity) => acc + quantity,
          0,
        ),
      );
    } catch (error) {
      console.error("Error updating quantity:", error);
      message.error("Error updating item quantity");
    } finally {
      setLoadingItems((prev) => ({
        ...prev,
        items: { ...prev.items, [item.itemId]: false },
      }));
    }
  };

  const handleItemClick = (item: Product) => {
    navigate(`/main/itemsdisplay/${item.itemId}`);
  };

  const handleAgentClick = (agent: Agent) => {
    navigate(`/${agent.assistantId}/${agent.agentId}/${agent.name}`);
  };

  const isItemUserAdded = (itemId: string): boolean => {
    return (cartItems[itemId] || 0) > 0;
  };

  const hasNoResults =
    data?.empty || (!data?.agents.length && !data?.items.length);

  // Keep voice-search products even when quantity is not provided by the API.
  const filteredData = useMemo(() => {
    if (!data) return null;

    // 1) Filter items inside categories
    const cleanedCategories: Category[] = (data.items || [])
      .map((cat) => {
        const items = Array.isArray(cat.itemsResponseDtoList)
          ? cat.itemsResponseDtoList
          : [];

        const cleanedItems = items.filter((prod) => {
          // ✅ don’t show if price/mrp is 0.0 or null or undefined
          if (!isValidNumber(prod.itemPrice)) return false;
          if (!isValidNumber(prod.itemMrp)) return false;
          if (!isValidText(prod.itemName)) return false; // ✅ show even if price is 0

          return true;
        }).map((prod) => ({
          ...prod,
          categoryName: prod.categoryName || cat.categoryName,
        }));
        const sortedCleanedItems = sortItemsByQuantityAndName(cleanedItems);
        // Filter and prioritize ASKOXY items first within each category
        // Prioritize ASKOXY items first within the sorted list
        const askoxyItems = sortedCleanedItems.filter((item) =>
          item.itemName?.toLowerCase().includes("askoxy"),
        );
        const otherItems = sortedCleanedItems.filter(
          (item) => !item.itemName?.toLowerCase().includes("askoxy"),
        );
        const finalSortedItems = [...askoxyItems, ...otherItems];
        return {
          ...cat,
          // ✅ hide logo if invalid (we’ll also hide while rendering)
          categoryLogo: isValidImageUrl(cat.categoryLogo)
            ? cat.categoryLogo
            : "",
          // ✅ hide name if invalid
          categoryName: isValidText(cat.categoryName) ? cat.categoryName : "",
          itemsResponseDtoList: finalSortedItems, // Use the newly sorted list
        };
      })
      // remove categories that have no valid name OR no valid items
      .filter(
        (cat) =>
          isValidText(cat.categoryName) && cat.itemsResponseDtoList.length > 0,
      );

    let finalCategories: Category[] = cleanedCategories;

    // 3) Filter agents minimal safety (optional)
    const cleanedAgents: Agent[] = (data.agents || []).filter((a) =>
      isValidText(a?.name),
    );

    return {
      ...data,
      agents: cleanedAgents,
      items: finalCategories,
    };
  }, [data, selectedCategory]);

  const allProducts = useMemo(() => {
    if (!filteredData?.items) return [];
    return filteredData.items.flatMap((cat) =>
      Array.isArray(cat.itemsResponseDtoList) ? cat.itemsResponseDtoList : [],
    );
  }, [filteredData]);

  if (
    !voiceSearchPending &&
    !isVoiceSearchMode &&
    (!query || query.trim().length < MIN_SEARCH_LENGTH)
  ) {
    return (
      <div style={{ padding: "40px 24px", textAlign: "center" }}>
        <Alert
          message="Query too short or missing. Minimum 3 characters required."
          type="warning"
          showIcon
          action={<Button onClick={handleBack}>Go Back</Button>}
        />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "white" }}>
      <div
        className="px-2 sm:px-3 md:px-4"
        style={{
          maxWidth: 1400,
          margin: "0 auto",
          paddingTop: 20,
          paddingBottom: 20,
        }}
      >
        {/* Breadcrumb */}
        <Space style={{ marginBottom: 16 }}>
          <Home
            size={18}
            onClick={() => navigate("/main/dashboard/home")}
            style={{ color: "#5c3391", cursor: "pointer" }}
          />
          <ChevronRight size={16} color="#999" />
          <Text>
            {isVoiceSearchMode ? "Voice" : "Search"}: "
            {voicePayload?.keyword || voicePayload?.transcript || query}"
          </Text>
        </Space>
        {/* Voice Search Alert */}
        {/* {isVoiceSearchMode && (
          <Alert
            style={{ marginBottom: 12 }}
            type="info"
            showIcon
            message={`Voice search: "${voicePayload?.transcript || voicePayload?.keyword || query}"`}
            description={
              voicePayload?.keyword && voicePayload?.transcript
                ? `Matched keyword: ${voicePayload.keyword}`
                : undefined
            }
          />
        )} */}

        {(isLoading || voiceSearchPending) && (
          <div style={{ textAlign: "center", padding: "60px 0" }}>
            <Spin
              size="large"
              tip={
                voiceSearchPending
                  ? "Processing your voice search..."
                  : "Loading results..."
              }
            />
          </div>
        )}

        {error && !isLoading && !voiceSearchPending && (
          <Alert
            message={error}
            type="error"
            showIcon
            action={
              <Button
                onClick={() => {
                  navigate("/main/dashboard/home", {
                    replace: true,
                    state: { clearSearch: true },
                  });
                }}
              >
                Try Again
              </Button>
            }
          />
        )}

        {!isLoading && !voiceSearchPending && hasNoResults && (
          <Empty
            description={
              isVoiceSearchMode
                ? "No products found for your voice search. Try speaking again with a different query."
                : "No results found. Try a different search term."
            }
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Button type="primary" onClick={handleBack}>
              {isVoiceSearchMode ? "Try Voice Search Again" : "New Search"}
            </Button>
          </Empty>
        )}

        {!isLoading && !voiceSearchPending && !hasNoResults && filteredData && (
          <>
            {/* Products Section */}
            {filteredData.items.length > 0 && (
              <>
                {/* Category Selection - REDUCED SIZE */}
                {/* Category Selection - MOBILE HORIZONTAL SCROLLABLE */}
                <div
                  style={{
                    marginBottom: 12,
                    overflowX: "auto", // 🔥 horizontal scroll only
                    WebkitOverflowScrolling: "touch",
                  }}
                >
                  <div
                    style={{
                      display: "inline-flex", // ✅ keep items in one row
                      gap: 8,
                      paddingBottom: 4,
                      minWidth: "max-content", // ✅ prevents squishing
                    }}
                  >
                    <Card
                      hoverable
                      onClick={() => setSelectedCategory(null)}
                      style={{
                        textAlign: "center",
                        width: 85,
                        height: 100,
                        border:
                          selectedCategory === null
                            ? "2px solid #5c3391"
                            : "1px solid #e8e8e8",
                        borderRadius: 10,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                      bodyStyle={{
                        padding: "8px 6px",
                        display: "flex",
                        flexDirection: "column", // ✅ IMPORTANT: stack vertically
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6, // ✅ space between image and text
                      }}
                    >
                      <Image
                        src="https://i.ibb.co/LDWKjwn9/all-items-ebf30412cf8992d42b1b.png"
                        alt="All Items"
                        height={48}
                        width={48}
                        preview={false}
                        style={{
                          objectFit: "cover",
                          borderRadius: "50%",
                          border:
                            selectedCategory === null
                              ? "2px solid #5c3391"
                              : "1px solid #ddd",
                          padding: 3,
                          background:
                            selectedCategory === null ? "#f5f0ff" : "#fafafa",
                          transition: "all 0.3s ease",
                        }}
                        fallback=""
                      />

                      <Text
                        strong
                        style={{
                          color: selectedCategory === null ? "#5c3391" : "#333",
                          fontSize: 11,
                          lineHeight: "14px",
                          textAlign: "center",
                        }}
                      >
                        All
                      </Text>
                    </Card>

                    {filteredData.items.map((category) => {
                      // ✅ if category name is invalid, don’t render at all
                      if (!isValidText(category.categoryName)) return null;

                      const isSelected =
                        selectedCategory === category.categoryName;

                      return (
                        <Card
                          key={category.categoryName}
                          hoverable
                          onClick={() =>
                            handleCategorySelect(category.categoryName)
                          }
                          style={{
                            textAlign: "center",
                            width: 85,
                            height: 100,
                            border: isSelected
                              ? "2px solid #5c3391"
                              : "1px solid #e8e8e8",

                            borderRadius: 10,
                            background: "#fff",
                            transition: "all 0.3s ease",
                            cursor: "pointer",
                            boxShadow: isSelected
                              ? "0 3px 8px rgba(92, 51, 145, 0.2)"
                              : "0 2px 4px rgba(0,0,0,0.05)",
                            flexShrink: 0,
                          }}
                          bodyStyle={{
                            padding: "8px 6px",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {/* ✅ Category Image ONLY if valid */}
                          {isValidImageUrl(category.categoryLogo) && (
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center",
                                width: "100%",
                                marginBottom: 6,
                              }}
                            >
                              <Image
                                src={category.categoryLogo}
                                alt={category.categoryName}
                                height={48}
                                width={48}
                                preview={false}
                                style={{
                                  objectFit: "cover",
                                  borderRadius: "50%",
                                  border: isSelected
                                    ? "2px solid #5c3391"
                                    : "1px solid #ddd",
                                  padding: 3,
                                  background: isSelected
                                    ? "#f5f0ff"
                                    : "#fafafa",
                                  transition: "all 0.3s ease",
                                }}
                                fallback=""
                              />
                            </div>
                          )}

                          {/* ✅ Category Name ONLY if valid */}
                          {isValidText(category.categoryName) && (
                            <Text
                              strong
                              style={{
                                fontSize: 11,
                                lineHeight: "14px",
                                color: isSelected ? "#5c3391" : "#333",
                                textAlign: "center",
                                marginTop: 2,
                                whiteSpace: "normal",
                              }}
                            >
                              {category.categoryName}
                            </Text>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>

                <div ref={productsTopRef} />

                {selectedCategory === null ? (
                  // ✅ ALL: show one grid ONLY ONCE (no repeat)
                  <div className="search-grid-wrap">
                    <div className="search-grid">
                      {allProducts.map((product) => {
                        // ✅ HARD GUARD: if price/mrp invalid -> DON’T render
                        if (
                          !isValidNumber(product.itemPrice) ||
                          !isValidNumber(product.itemMrp)
                        ) {
                          return null;
                        }

                        const discount = calculateDiscount(
                          product.itemMrp,
                          product.itemPrice,
                        );
                        const showWeight = isValidNumber(product.weight);
                        const unitDisplay = isValidText(product.units)
                          ? product.units
                          : "";
                        const showCoins = isValidNumber(product.bmvCoins);
                        const availableQty =
                          product.quantity === null ||
                          product.quantity === undefined
                            ? null
                            : Number(product.quantity);
                        const isOutOfStock =
                          availableQty !== null && availableQty <= 0;
                        return (
                          <div
                            key={product.itemId}
                            className="search-grid-item"
                          >
                            <Badge.Ribbon
                              text={
                                isOutOfStock ? "SOLD OUT" : `${discount}% Off`
                              }
                              color={isOutOfStock ? "#d4a574" : "#10b981"}
                              style={{
                                display:
                                  discount > 0 || isOutOfStock
                                    ? "block"
                                    : "none",
                                fontSize: 13,
                                fontWeight: 600,
                                color: isOutOfStock ? "#fff" : "white",
                              }}
                            >
                              <Card
                                hoverable
                                onClick={() => handleItemClick(product)}
                                style={{
                                  height: "auto",
                                  minHeight: 380,
                                  borderRadius: 12,
                                  boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
                                  transition: "all 0.3s ease",
                                  display: "flex",
                                  flexDirection: "column",
                                  justifyContent: "space-between",
                                }}
                                bodyStyle={{
                                  display: "flex",
                                  flexDirection: "column",
                                  padding: 16,
                                  height: "100%",
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform =
                                    "translateY(-4px)";
                                  e.currentTarget.style.boxShadow =
                                    "0 8px 16px rgba(92, 51, 145, 0.15)";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform =
                                    "translateY(0)";
                                  e.currentTarget.style.boxShadow =
                                    "0 2px 8px rgba(0, 0, 0, 0.08)";
                                }}
                              >
                                <div
                                  style={{
                                    width: "100%",
                                    height: 160,
                                    borderRadius: 10,
                                    background: "#f9f9f9",
                                    overflow: "hidden",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    marginBottom: 12,
                                  }}
                                >
                                  {isValidImageUrl(product.itemImage) ? (
                                    <Image
                                      src={resolveAskoxyUrl(product.itemImage)}
                                      alt={product.itemName}
                                      height={160}
                                      width="100%"
                                      preview={false}
                                      style={{
                                        objectFit: "contain",
                                        borderRadius: 10,
                                      }}
                                      fallback=""
                                    />
                                  ) : (
                                    <div
                                      style={{ color: "#999", fontSize: 12 }}
                                    >
                                      No Image
                                    </div>
                                  )}
                                </div>

                                <div
                                  style={{
                                    flexGrow: 1,
                                    display: "flex",
                                    flexDirection: "column",
                                    justifyContent: "space-between",
                                  }}
                                >
                                  <div>
                                    {isValidText(product.itemName) ? (
                                      <Title
                                        level={5}
                                        ellipsis={{ rows: 2 }}
                                        style={{
                                          marginBottom: 8,
                                          fontWeight: 600,
                                          color: "#1a1a1a",
                                          fontSize: 15,
                                          lineHeight: 1.4,
                                          minHeight: 42,
                                        }}
                                      >
                                        {product.itemName}
                                      </Title>
                                    ) : (
                                      <Title
                                        level={5}
                                        style={{ marginBottom: 8 }}
                                      >
                                        Item
                                      </Title>
                                    )}

                                    {/* Weight & Silver Offer Tooltip */}
                                    <div className="flex items-center justify-between gap-1 min-h-[1.5rem] mb-2">
                                      {showWeight ? (
                                        <Text
                                          type="secondary"
                                          style={{
                                            fontSize: 13,
                                            color: "#666",
                                          }}
                                        >
                                          Weight: {product.weight}
                                          {unitDisplay ? ` ${unitDisplay}` : ""}
                                        </Text>
                                      ) : (
                                        <span />
                                      )}
                                      {/* {isSilverProduct(product) && product.itemId && (
                                        <SilverOfferTooltip
                                          itemId={product.itemId}
                                          weight={product.weight}
                                          units={product.units}
                                          itemName={product.itemName}
                                          itemPrice={product.itemPrice}
                                          categoryType={product.categoryType}
                                          categoryName={product.categoryName}
                                        />
                                      )} */}
                                    </div>

                                    {showCoins && (
                                      <Tag
                                        style={{
                                          background:
                                            "linear-gradient(135deg, #fff4e6 0%, #ffe7ba 100%)",
                                          color: "#d46b08",
                                          border: "1px solid #ffd591",
                                          fontWeight: 600,
                                          fontSize: 11,
                                          padding: "2px 8px",
                                          marginBottom: 10,
                                          display: "inline-block",
                                        }}
                                      >
                                        Earn {product.bmvCoins} BMVCOINS
                                      </Tag>
                                    )}

                                    <div
                                      style={{
                                        marginBottom: 12,
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 8,
                                      }}
                                    >
                                      <Text
                                        strong
                                        style={{
                                          fontSize: 22,
                                          color: "#1a1a1a",
                                          fontWeight: 700,
                                        }}
                                      >
                                        ₹
                                        {Number(
                                          product.itemPrice,
                                        ).toLocaleString()}
                                      </Text>
                                      <Text
                                        delete
                                        type="secondary"
                                        style={{ fontSize: 14, color: "#999" }}
                                      >
                                        ₹
                                        {Number(
                                          product.itemMrp,
                                        ).toLocaleString()}
                                      </Text>
                                    </div>
                                  </div>

                                  <div onClick={(e) => e.stopPropagation()}>
                                    {isItemUserAdded(product.itemId) ? (
                                      <div className="grid grid-cols-2 gap-1.5 items-center">
                                        <div className="flex items-center justify-between bg-purple-50 rounded-lg p-0.5 sm:p-1 border border-purple-200">
                                          <button
                                            type="button"
                                            className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center bg-white rounded shadow-2xs text-purple-700 font-bold text-xs cursor-pointer border-none"
                                            onClick={() =>
                                              handleQuantityChange(product, false)
                                            }
                                            disabled={
                                              loadingItems.items[product.itemId]
                                            }
                                          >
                                            {loadingItems.items[product.itemId] ? (
                                              <Loader2 className="animate-spin" size={12} />
                                            ) : (
                                              "-"
                                            )}
                                          </button>

                                          <span className="font-bold text-xs text-purple-800 px-1">
                                            {cartItems[product.itemId] || 0}
                                          </span>

                                          <button
                                            type="button"
                                            className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center bg-white rounded shadow-2xs text-purple-700 font-bold text-xs cursor-pointer border-none ${
                                              availableQty !== null &&
                                              (cartItems[product.itemId] || 0) >= availableQty
                                                ? "opacity-50 cursor-not-allowed"
                                                : ""
                                            }`}
                                            onClick={() =>
                                              handleQuantityChange(product, true)
                                            }
                                            disabled={
                                              availableQty !== null &&
                                              (cartItems[product.itemId] || 0) >= availableQty
                                            }
                                          >
                                            {loadingItems.items[product.itemId] ? (
                                              <Loader2 className="animate-spin" size={12} />
                                            ) : (
                                              "+"
                                            )}
                                          </button>
                                        </div>

                                        <button
                                          type="button"
                                          className="ab-06__btn ab-06__btn--buynow w-full py-1.5 sm:py-2 px-1 text-xs font-bold shadow-2xs whitespace-nowrap leading-none"
                                          onClick={() => handleBuyNow(product)}
                                          disabled={isOutOfStock}
                                        >
                                          <span>Buy Now</span>
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-2 gap-1.5">
                                        <button
                                          type="button"
                                          className={`ab-06__btn ab-06__btn--cart w-full py-1.5 sm:py-2 px-1 text-[11px] sm:text-xs font-bold shadow-2xs whitespace-nowrap leading-none ${
                                            isOutOfStock
                                              ? "opacity-50 cursor-not-allowed border-gray-300 text-gray-400"
                                              : ""
                                          }`}
                                          onClick={() => {
                                            if (isOutOfStock) return;
                                            handleAddToCart(product);
                                          }}
                                          disabled={
                                            isOutOfStock ||
                                            loadingItems.items[product.itemId]
                                          }
                                        >
                                          <span>
                                            {loadingItems.items[product.itemId] ? (
                                              <Loader2 className="animate-spin inline-block" size={12} />
                                            ) : isOutOfStock ? (
                                              "Sold Out"
                                            ) : (
                                              "Add to Cart"
                                            )}
                                          </span>
                                        </button>

                                        <button
                                          type="button"
                                          className={`ab-06__btn ab-06__btn--buynow w-full py-1.5 sm:py-2 px-1 text-[11px] sm:text-xs font-bold shadow-2xs whitespace-nowrap leading-none ${
                                            isOutOfStock
                                              ? "opacity-50 cursor-not-allowed border-gray-400 text-gray-400"
                                              : ""
                                          }`}
                                          onClick={() => {
                                            if (isOutOfStock) return;
                                            handleBuyNow(product);
                                          }}
                                          disabled={
                                            isOutOfStock ||
                                            loadingItems.items[product.itemId]
                                          }
                                        >
                                          <span>
                                            {isOutOfStock ? "Sold Out" : "Buy Now"}
                                          </span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </Card>
                            </Badge.Ribbon>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  // ✅ CATEGORY selected: ONLY that category items (others disappear)
                  <div className="search-grid-wrap">
                    <div className="search-grid">
                      {filteredData.items
                        .find((c) => c.categoryName === selectedCategory)
                        ?.itemsResponseDtoList.map((product) => {
                          if (
                            !isValidNumber(product.itemPrice) ||
                            !isValidNumber(product.itemMrp)
                          ) {
                            return null;
                          }

                          const discount = calculateDiscount(
                            product.itemMrp,
                            product.itemPrice,
                          );
                          const showWeight = isValidNumber(product.weight);
                          const unitDisplay = isValidText(product.units)
                            ? product.units
                            : "";
                          const showCoins = isValidNumber(product.bmvCoins);
                          const availableQty =
                            product.quantity === null ||
                            product.quantity === undefined
                              ? null
                              : Number(product.quantity);
                          const isOutOfStock =
                            availableQty !== null && availableQty <= 0;
                          // ✅ SAME CARD UI (copy-pasted exactly like above)
                          return (
                            <div
                              key={product.itemId}
                              className="search-grid-item"
                            >
                              <Badge.Ribbon
                                text={
                                  isOutOfStock ? "SOLD OUT" : `${discount}% Off`
                                }
                                color={isOutOfStock ? "#d4a574" : "#10b981"}
                                style={{
                                  display:
                                    discount > 0 || isOutOfStock
                                      ? "block"
                                      : "none",
                                  fontSize: 13,
                                  fontWeight: 600,
                                  color: isOutOfStock ? "#fff" : "white",
                                }}
                              >
                                <Card
                                  hoverable
                                  onClick={() => handleItemClick(product)}
                                  style={{
                                    height: "auto",
                                    minHeight: 380,
                                    borderRadius: 12,
                                    boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
                                    transition: "all 0.3s ease",
                                    display: "flex",
                                    flexDirection: "column",
                                    justifyContent: "space-between",
                                  }}
                                  bodyStyle={{
                                    display: "flex",
                                    flexDirection: "column",
                                    padding: 16,
                                    height: "100%",
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.transform =
                                      "translateY(-4px)";
                                    e.currentTarget.style.boxShadow =
                                      "0 8px 16px rgba(92, 51, 145, 0.15)";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.transform =
                                      "translateY(0)";
                                    e.currentTarget.style.boxShadow =
                                      "0 2px 8px rgba(0, 0, 0, 0.08)";
                                  }}
                                >
                                  <div
                                    style={{
                                      width: "100%",
                                      height: 160,
                                      borderRadius: 10,
                                      background: "#f9f9f9",
                                      overflow: "hidden",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      marginBottom: 12,
                                    }}
                                  >
                                    {isValidImageUrl(product.itemImage) ? (
                                      <Image
                                        src={resolveAskoxyUrl(product.itemImage)}
                                        alt={product.itemName}
                                        height={160}
                                        width="100%"
                                        preview={false}
                                        style={{
                                          objectFit: "contain",
                                          borderRadius: 10,
                                        }}
                                        fallback=""
                                      />
                                    ) : (
                                      <div
                                        style={{ color: "#999", fontSize: 12 }}
                                      >
                                        No Image
                                      </div>
                                    )}
                                  </div>

                                  <div
                                    style={{
                                      flexGrow: 1,
                                      display: "flex",
                                      flexDirection: "column",
                                      justifyContent: "space-between",
                                    }}
                                  >
                                    <div>
                                      {isValidText(product.itemName) ? (
                                        <Title
                                          level={5}
                                          ellipsis={{ rows: 2 }}
                                          style={{
                                            marginBottom: 8,
                                            fontWeight: 600,
                                            color: "#1a1a1a",
                                            fontSize: 15,
                                            lineHeight: 1.4,
                                            minHeight: 42,
                                          }}
                                        >
                                          {product.itemName}
                                        </Title>
                                      ) : (
                                        <Title
                                          level={5}
                                          style={{ marginBottom: 8 }}
                                        >
                                          Item
                                        </Title>
                                      )}

                                      {/* Weight & Silver Offer Tooltip */}
                                      <div className="flex items-center justify-between gap-1 min-h-[1.5rem] mb-2">
                                        {showWeight ? (
                                          <Text
                                            type="secondary"
                                            style={{
                                              fontSize: 13,
                                              color: "#666",
                                            }}
                                          >
                                            Weight: {product.weight}
                                            {unitDisplay ? ` ${unitDisplay}` : ""}
                                          </Text>
                                        ) : (
                                          <span />
                                        )}
                                        {isSilverProduct(product) && product.itemId && (
                                          <SilverOfferTooltip
                                            itemId={product.itemId}
                                            weight={product.weight}
                                            units={product.units}
                                            itemName={product.itemName}
                                            itemPrice={product.itemPrice}
                                            categoryType={product.categoryType}
                                            categoryName={product.categoryName}
                                          />
                                        )}
                                      </div>

                                      {showCoins && (
                                        <Tag
                                          style={{
                                            background:
                                              "linear-gradient(135deg, #fff4e6 0%, #ffe7ba 100%)",
                                            color: "#d46b08",
                                            border: "1px solid #ffd591",
                                            fontWeight: 600,
                                            fontSize: 11,
                                            padding: "2px 8px",
                                            marginBottom: 10,
                                            display: "inline-block",
                                          }}
                                        >
                                          Earn {product.bmvCoins} BMVCOINS
                                        </Tag>
                                      )}

                                      <div
                                        style={{
                                          marginBottom: 12,
                                          display: "flex",
                                          alignItems: "center",
                                          gap: 8,
                                        }}
                                      >
                                        <Text
                                          strong
                                          style={{
                                            fontSize: 22,
                                            color: "#1a1a1a",
                                            fontWeight: 700,
                                          }}
                                        >
                                          ₹
                                          {Number(
                                            product.itemPrice,
                                          ).toLocaleString()}
                                        </Text>
                                        <Text
                                          delete
                                          type="secondary"
                                          style={{
                                            fontSize: 14,
                                            color: "#999",
                                          }}
                                        >
                                          ₹
                                          {Number(
                                            product.itemMrp,
                                          ).toLocaleString()}
                                        </Text>
                                      </div>
                                    </div>

                                    <div onClick={(e) => e.stopPropagation()}>
                                      {isItemUserAdded(product.itemId) ? (
                                        <div className="grid grid-cols-2 gap-1.5 items-center">
                                          <div className="flex items-center justify-between bg-purple-50 rounded-lg p-0.5 sm:p-1 border border-purple-200">
                                            <button
                                              type="button"
                                              className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center bg-white rounded shadow-2xs text-purple-700 font-bold text-xs cursor-pointer border-none"
                                              onClick={() =>
                                                handleQuantityChange(
                                                  product,
                                                  false,
                                                )
                                              }
                                              disabled={
                                                loadingItems.items[product.itemId]
                                              }
                                            >
                                              {loadingItems.items[product.itemId] ? (
                                                <Loader2 className="animate-spin" size={12} />
                                              ) : (
                                                "-"
                                              )}
                                            </button>

                                            <span className="font-bold text-xs text-purple-800 px-1">
                                              {cartItems[product.itemId] || 0}
                                            </span>

                                            <button
                                              type="button"
                                              className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center bg-white rounded shadow-2xs text-purple-700 font-bold text-xs cursor-pointer border-none ${
                                                availableQty !== null &&
                                                (cartItems[product.itemId] ||
                                                  0) >= availableQty
                                                  ? "opacity-50 cursor-not-allowed"
                                                  : ""
                                              }`}
                                              onClick={() =>
                                                handleQuantityChange(
                                                  product,
                                                  true,
                                                )
                                              }
                                              disabled={
                                                availableQty !== null &&
                                                (cartItems[product.itemId] ||
                                                  0) >= availableQty
                                              }
                                            >
                                              {loadingItems.items[product.itemId] ? (
                                                <Loader2 className="animate-spin" size={12} />
                                              ) : (
                                                "+"
                                              )}
                                            </button>
                                          </div>

                                          <button
                                            type="button"
                                            className="ab-06__btn ab-06__btn--buynow w-full py-1.5 sm:py-2 px-1 text-xs font-bold shadow-2xs whitespace-nowrap leading-none"
                                            onClick={() => handleBuyNow(product)}
                                            disabled={isOutOfStock}
                                          >
                                            <span>Buy Now</span>
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="grid grid-cols-2 gap-1.5">
                                          <button
                                            type="button"
                                            className={`ab-06__btn ab-06__btn--cart w-full py-1.5 sm:py-2 px-1 text-[11px] sm:text-xs font-bold shadow-2xs whitespace-nowrap leading-none ${
                                              isOutOfStock
                                                ? "opacity-50 cursor-not-allowed border-gray-300 text-gray-400"
                                                : ""
                                            }`}
                                            onClick={() => {
                                              if (isOutOfStock) return;
                                              handleAddToCart(product);
                                            }}
                                            disabled={
                                              isOutOfStock ||
                                              loadingItems.items[product.itemId]
                                            }
                                          >
                                            <span>
                                              {loadingItems.items[product.itemId] ? (
                                                <Loader2 className="animate-spin inline-block" size={12} />
                                              ) : isOutOfStock ? (
                                                "Sold Out"
                                              ) : (
                                                "Add to Cart"
                                              )}
                                            </span>
                                          </button>

                                          <button
                                            type="button"
                                            className={`ab-06__btn ab-06__btn--buynow w-full py-1.5 sm:py-2 px-1 text-[11px] sm:text-xs font-bold shadow-2xs whitespace-nowrap leading-none ${
                                              isOutOfStock
                                                ? "opacity-50 cursor-not-allowed border-gray-400 text-gray-400"
                                                : ""
                                            }`}
                                            onClick={() => {
                                              if (isOutOfStock) return;
                                              handleBuyNow(product);
                                            }}
                                            disabled={
                                              isOutOfStock ||
                                              loadingItems.items[product.itemId]
                                            }
                                          >
                                            <span>
                                              {isOutOfStock ? "Sold Out" : "Buy Now"}
                                            </span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </Card>
                              </Badge.Ribbon>
                            </div>
                          );
                        }) || null}
                    </div>
                  </div>
                )}
              </>
            )}
            {filteredData.agents.length > 0 && (
              <div style={{ marginBottom: 32 }}>
                <Title
                  level={4}
                  style={{
                    marginBottom: 16,
                    color: "#5c3391",
                    fontWeight: 700,
                  }}
                >
                  AI Assistants
                </Title>
                <div className="search-grid-wrap">
                  <div className="search-grid">
                    {filteredData.agents.map((agent, index) => {
                      const initials = agent.name
                        ? agent.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()
                        : "AI";

                      const bgColors = [
                        "#5c3391",
                        "#312c74",
                        "#8e44ad",
                        "#9b59b6",
                        "#6a1b9a",
                        "#4a148c",
                        "#7b1fa2",
                      ];
                      const color = bgColors[index % bgColors.length];

                      const agentImg = agent.imageUrl || agent.profileImagePath;
                      const showAgentImg = isValidImageUrl(agentImg);

                      return (
                        <div key={agent.agentId} className="search-grid-item">
                          {/* <Badge.Ribbon
                            text={agent.status}
                            color={agent.activeStatus ? "green" : "red"}
                          > */}
                            <Card
                              hoverable
                              onClick={() => handleAgentClick(agent)}
                              style={{
                                height: "auto",
                                minHeight: 360,
                                borderRadius: 12,
                                boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
                                transition: "all 0.3s ease",
                              }}
                              bodyStyle={{
                                padding: 16,
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                              }}
                            >
                              {/* ✅ Image with 4-side rounded */}
                              <div
                                style={{
                                  width: "100%",
                                  height: 160,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  borderRadius: 12, // ✅ rounded 4 sides
                                  background: "#fafafa",
                                  overflow: "hidden",
                                  marginBottom: 12,
                                }}
                              >
                                {showAgentImg ? (
                                  <Image
                                    src={agentImg}
                                    alt={agent.name}
                                    height={160}
                                    width="100%"
                                    preview={false}
                                    style={{
                                      objectFit: "cover",
                                      borderRadius: 12, // ✅ rounded 4 sides
                                    }}
                                    fallback=""
                                  />
                                ) : (
                                  <div
                                    style={{
                                      height: 90,
                                      width: 90,
                                      borderRadius: 14,
                                      backgroundColor: color,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: 30,
                                      fontWeight: "bold",
                                      color: "white",
                                      textTransform: "uppercase",
                                    }}
                                  >
                                    {initials}
                                  </div>
                                )}
                              </div>

                              {/* Agent Info */}
                              <div style={{ textAlign: "left" }}>
                                <Title
                                  level={5}
                                  ellipsis
                                  style={{
                                    marginBottom: 6,
                                    color: "#333",
                                    fontWeight: 600,
                                  }}
                                >
                                  {agent.name}
                                </Title>

                                <Paragraph
                                  type="secondary"
                                  ellipsis={{ rows: 3 }}
                                  style={{ fontSize: 13, color: "#555" }}
                                >
                                  {agent.description ||
                                    "No description available"}
                                </Paragraph>

                                <Button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAgentClick(agent);
                                  }}
                                  style={{
                                    backgroundColor: "#008cba",
                                    color: "white",
                                    border: "none",
                                    width: "100%",
                                    marginTop: 10,
                                    borderRadius: 10,
                                    fontWeight: 600,
                                    height: 42,
                                  }}
                                >
                                  View
                                </Button>
                              </div>
                            </Card>
                          {/* </Badge.Ribbon> */}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default SearchMain;
