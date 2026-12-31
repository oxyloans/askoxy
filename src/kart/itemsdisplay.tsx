import React, { useEffect, useState, useRef, useContext } from "react";
import { customerApi } from "../utils/axiosInstance";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import DOMPurify from "dompurify";
import { message, Modal } from "antd";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";

import {
  ShoppingCart,
  Home,
  ChevronRight,
  Info,
  Minus,
  Plus,
  Package2,
  Star,
  Bot,
  Send,
  X,
  MessageCircle,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  Maximize2,
  Sparkles,
  Gem,
  Tag,
  CheckCircle2,
} from "lucide-react";
import Footer from "../components/Footer";
import { CartContext } from "../until/CartContext";
import { AxiosError } from "axios";
import BASE_URL, { resolveAskoxyUrl } from "../Config";
import {
  OxyGoldRedirectBanner,
  OxyGoldRedirectModal,
  OxyGoldRedirectAction,
  isGoldOrSilverItem,
} from "../components/OxyGoldRedirectModal";

interface Item {
  itemId: string;
  itemName: string;
  itemImage: string;
  itemDescription: string;
  itemMrp: number;
  priceMrp: number | string;
  weight: string;
  itemUrl: string;
  itemPrice: number;
  itemWeight: number;
  weightUnit: string;
  units: string;
  category: string;
  categoryType?: string;
  image: string;
  quantity: number;
  status?: string;
  bmvCoins?: number;
}

interface CartItem {
  itemId: string;
  cartQuantity: number;
  cartId: string;
  status: string;
  itemName: string;
  weight: number;
}

interface Message {
  id: number;
  text: string;
  type: "sent" | "received" | "system";
  role: "user" | "assistant";
  content: string;
  isImage?: boolean;
}

interface GoldPriceUrl {
  id: string;
  goLdUrls: string | null;
  description: string;
}

interface FullscreenImage extends GoldImage {
  index: number;
}
interface GoldImage {
  [key: string]: any;
  id: string;
  imageUrl: string;
}

interface ItemImage {
  imageId: string;
  imageUrl: string;
  itemId: string;
}

interface GoldRateBreakdown {
  gstAmount: number;
  totalAmount: number;
  itemPrice: number;
  gstPercentage: number;
  categoryType?: string;
  weight?: number;
  itemAmount: number;
  makingAmount: number;
  makingCharges: number;
  discountAmount?: number;
}

interface SilverMakingCharge {
  grams: number;
  makingAmount: number;
}

const ItemDisplayPage = () => {
  const { itemId } = useParams<{ itemId: string }>();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [itemDetails, setItemDetails] = useState<Item | null>(
    state?.item || null,
  );
  const [itemImages, setItemImages] = useState<ItemImage[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [relatedItems, setRelatedItems] = useState<Item[]>([]);
  const [cartItems, setCartItems] = useState<Record<string, number>>({});
  const [cartData, setCartData] = useState<CartItem[]>([]);
  const [fullscreenImage, setFullscreenImage] =
    useState<FullscreenImage | null>(null);
  const [wasModalOpen, setWasModalOpen] = useState<boolean>(false);
  const [isBmvModalVisible, setIsBmvModalVisible] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const customerId = localStorage.getItem("userId");
  const token = localStorage.getItem("accessToken");
  const [showChatSection, setShowChatSection] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const breakdownRef = useRef<HTMLDivElement>(null);
  const [loadingItems, setLoadingItems] = useState<{
    items: { [key: string]: boolean };
    status: { [key: string]: string };
  }>({
    items: {},
    status: {},
  });
  const [comboAddOnModal, setComboAddOnModal] = useState<{
    visible: boolean;
    items: any[];
    itemCount: number;
  }>({
    visible: false,
    items: [],
    itemCount: 0,
  });

  const [hasAddedComboAddOn, setHasAddedComboAddOn] = useState(false);
  const [modalData, setModalData] = useState<{
    images: GoldImage[];
    urls: string[];
  }>({ images: [], urls: [] });
  const [offerModal, setOfferModal] = useState<{
    visible: boolean;
    content: string;
  }>({
    visible: false,
    content: "",
  });
  const [goldPriceUrls, setGoldPriceUrls] = useState<
    GoldPriceUrl | undefined
  >();
  const [goldPriceModal, setGoldPriceModal] = useState<{
    visible: boolean;
    urls: string[];
    images: GoldImage[];
  }>({
    visible: false,
    urls: [],
    images: [],
  });
  const [displayedOffers, setDisplayedOffers] = useState<Set<string>>(
    new Set(),
  );
  const [goldRateBreakdown, setGoldRateBreakdown] =
    useState<GoldRateBreakdown | null>(null);
  const [silverMakingRules, setSilverMakingRules] = useState<
    SilverMakingCharge[]
  >([]);
  const [goldRateLoading, setGoldRateLoading] = useState(false);
  const [showGoldBreakdown, setShowGoldBreakdown] = useState(false);
  const [showSilverOfferModal, setShowSilverOfferModal] = useState(false);
  const [silverOfferShown, setSilverOfferShown] = useState(false);
  const [oxyGoldModal, setOxyGoldModal] = useState<{
    open: boolean;
    action: OxyGoldRedirectAction;
    itemName?: string;
  }>({ open: false, action: "add_to_cart" });
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("CartDisplay must be used within a CartProvider");
  }

  const { count, setCount } = context;

  const apiKey = "";

  const normalizeWeight = (value: any): number | null => {
    if (value === null || value === undefined) return null;
    const cleanedValue = String(value).replace(/[^0-9.]/g, "");
    const parsed = Number(cleanedValue);
    return isNaN(parsed) ? null : parsed;
  };

  const fetchSilverMakingRules = async (rateData: GoldRateBreakdown) => {
    if (rateData.categoryType?.toUpperCase() !== "SILVER") {
      setSilverMakingRules([]);
      return;
    }

    try {
      const response = await axios.get(
        `${BASE_URL}/order-service/getSilverMakingCharges`,
      );
      const list = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setSilverMakingRules(list);
    } catch (error) {
      console.error("Error fetching silver making charges:", error);
      setSilverMakingRules([]);
    }
  };

  const getSilverMakingCharge = (
    rateData: GoldRateBreakdown | null = goldRateBreakdown,
  ) => {
    if (rateData?.categoryType?.toUpperCase() !== "SILVER") return 0;
    const weight = Number(rateData.weight);
    if (!Number.isFinite(weight)) return 0;
    const matchingRule = silverMakingRules
      .filter((rule) => Number(rule.grams) === weight)
      .pop();
    return Number(matchingRule?.makingAmount) || 0;
  };

  const fetchGoldRateBreakdown = async (id: string) => {
    setGoldRateLoading(true);
    try {
      const response = await axios.get(
        `${BASE_URL}/product-service/getAllGoldAndSilverRates?itemId=${id}`,
      );
      setGoldRateBreakdown(response.data);
      await fetchSilverMakingRules(response.data);
    } catch (error) {
      console.error("Error fetching gold rate breakdown:", error);
      setGoldRateBreakdown(null);
    } finally {
      setGoldRateLoading(false);
    }
  };

  const fetchItemImages = async (id: string) => {
    try {
      const response = await customerApi.get(
        `${BASE_URL}/product-service/ImagesViewBasedOnItemId?itemId=${id}`,
      );
      console.log("Item images response:", response.data);
      setItemImages(response.data || []);
      setCurrentImageIndex(0);
    } catch (error) {
      console.error("Error fetching item images:", error);
      setItemImages([]);
    }
  };

  const scrollToBottom = () => {
    if (chatEndRef.current) {
      const chatContainer = chatEndRef.current.parentElement;
      if (chatContainer) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchCartData = async (itemId: string) => {
    const userId = localStorage.getItem("userId");
    const accessToken = localStorage.getItem("accessToken");

    if (!userId || !accessToken) {
      setCartItems({});
      setCartData([]);
      setCount(0);
      localStorage.setItem("cartCount", "0");
      return;
    }

    if (itemId) {
      setLoadingItems((prev) => ({
        ...prev,
        items: { ...prev.items, [itemId]: true },
      }));
    }

    try {
      const response = await customerApi.get(
        `${BASE_URL}/cart-service/cart/userCartInfo?customerId=${userId}`,
      );

      const customerCart: CartItem[] =
        response.data?.customerCartResponseList || [];

      console.log("fetchCartData API response:", response.data);

      const cartItemsMap: Record<string, number> = customerCart.reduce(
        (acc: Record<string, number>, item: CartItem) => {
          if (item.status === "ADD") {
            const quantity = item.cartQuantity ?? 0;
            acc[item.itemId] = (acc[item.itemId] ?? 0) + quantity;
            console.log(
              `Item ${item.itemId}: quantity=${quantity}, status=${item.status}`,
            );
          }
          return acc;
        },
        {},
      );

      const totalQuantity: number = customerCart.reduce(
        (sum: number, item: CartItem) => {
          const quantity = item.cartQuantity ?? 0;
          return sum + quantity;
        },
        0,
      );

      console.log("fetchCartData: ", {
        cartItemsMap,
        totalQuantity,
        customerCart,
      });

      const newDisplayedOffers = new Set(displayedOffers);

      const twoPlusOneItems = customerCart.filter(
        (item) => item.status === "ADD" && item.cartQuantity >= 2,
      );
      for (const addItem of twoPlusOneItems) {
        const freeItem = customerCart.find(
          (item) =>
            item.itemId === addItem.itemId &&
            item.status === "FREE" &&
            item.cartQuantity === 1 &&
            normalizeWeight(item.weight) === 1.0,
        );
        if (
          freeItem &&
          normalizeWeight(addItem.weight) === 1.0 &&
          !newDisplayedOffers.has(`2+1_${addItem.itemId}`)
        ) {
          setOfferModal({
            visible: true,
            content: `<b>2+1 Offer Is Active.</b><br><br>Buy 2 Bags of ${
              addItem.itemName
            } of ${normalizeWeight(addItem.weight)} Kg and get 1 Bag of ${
              freeItem.itemName
            } of ${normalizeWeight(
              freeItem.weight,
            )} Kg for free offer has been applied.<br><br><i style="color: grey;"><strong>Note: </strong>This offer is only applicable once.</i>`,
          });
          newDisplayedOffers.add(`2+1_${addItem.itemId}`);
        }
      }

      const fivePlusTwoItems = customerCart.filter(
        (item) =>
          item.status === "ADD" &&
          normalizeWeight(item.weight) === 5.0 &&
          item.cartQuantity >= 1,
      );
      for (const addItem of fivePlusTwoItems) {
        const freeItems = customerCart.find(
          (item) =>
            item.status === "FREE" &&
            normalizeWeight(item.weight) === 1.0 &&
            item.cartQuantity === 2,
        );
        if (freeItems && !newDisplayedOffers.has(`5+2_${addItem.itemId}`)) {
          setOfferModal({
            visible: true,
            content: `<b>5+2 Offer Is Active.</b><br><br>Buy 1 Bag of ${
              addItem.itemName
            } of ${normalizeWeight(addItem.weight)} Kg and get 2 Bags of ${
              freeItems.itemName
            } of ${normalizeWeight(
              freeItems.weight,
            )} Kg for free offer has been applied.<br><br><i style="color: grey;"><strong>Note: </strong>This offer is only applicable once.</i>`,
          });
          newDisplayedOffers.add(`5+2_${addItem.itemId}`);
        }
      }

      const containerOfferItems = customerCart.filter(
        (item) =>
          item.status === "ADD" &&
          (normalizeWeight(item.weight) === 10.0 ||
            normalizeWeight(item.weight) === 26.0) &&
          item.cartQuantity >= 1,
      );
      for (const addItem of containerOfferItems) {
        const freeContainer = customerCart.find(
          (item) =>
            item.status === "FREE" &&
            item.cartQuantity === 1 &&
            item.itemName.toLowerCase().includes("storage"),
        );
        if (
          freeContainer &&
          !newDisplayedOffers.has(`container_${addItem.itemId}`)
        ) {
          setOfferModal({
            visible: true,
            content: `<b>Special Offer!</b><br>Free Container added to the cart successfully.`,
          });
          newDisplayedOffers.add(`container_${addItem.itemId}`);
        }
      }

      setCartItems(cartItemsMap);
      setCartData(customerCart);
      setCount(totalQuantity);
      localStorage.setItem("cartCount", totalQuantity.toString());
      setDisplayedOffers(newDisplayedOffers);

      if (itemId) {
        setLoadingItems((prev) => ({
          ...prev,
          items: { ...prev.items, [itemId]: false },
          status: { ...prev.status, [itemId]: "" },
        }));
      }
    } catch (error) {
      console.error("Error fetching cart items:", error);
      setCartItems({});
      setCartData([]);
      setCount(0);
      localStorage.setItem("cartCount", "0");
      if (itemId) {
        setLoadingItems((prev) => ({
          ...prev,
          items: { ...prev.items, [itemId]: false },
          status: { ...prev.status, [itemId]: "" },
        }));
      }
      message.error("Failed to fetch cart data.");
    }
  };

  const loadAllPageData = async (id: string) => {
    setPageLoading(true);
    setGoldRateLoading(true);
    setSilverMakingRules([]);
    try {
      const groupItemsPromise = customerApi.get(
        `${BASE_URL}/product-service/showGroupItemsForCustomrs`,
      );
      const imagesPromise = customerApi.get(
        `${BASE_URL}/product-service/ImagesViewBasedOnItemId?itemId=${id}`,
      );
      const cartPromise = fetchCartData("");

      const [groupResResult, imagesResResult] = await Promise.allSettled([
        groupItemsPromise,
        imagesPromise,
      ]);

      let loadedItem: Item | null = null;
      let categoryTypeUpper = "";

      if (groupResResult.status === "fulfilled") {
        const groupRes = groupResResult.value;
        const allItems = (groupRes.data || []).flatMap((group: any) =>
          (group.categories || []).flatMap((category: any) =>
            (category.itemsResponseDtoList || []).map((item: any) => ({
              ...item,
              category: category.categoryName,
              categoryType: group.categoryType,
            })),
          ),
        );

        const availableItems = allItems.filter(
          (it: any) => it.quantity === undefined || it.quantity > 0,
        );

        const item =
          availableItems.find((it: Item) => it.itemId === id) ||
          allItems.find((it: Item) => it.itemId === id);

        if (item) {
          loadedItem = item;
          setItemDetails(item);
          categoryTypeUpper = item.categoryType?.toUpperCase() || "";

          const matchingGroup = (groupRes.data || []).find((group: any) =>
            (group.categories || []).some((category: any) =>
              (category.itemsResponseDtoList || []).some(
                (it: any) => it.itemId === item.itemId,
              ),
            ),
          );

          const matchingCategory = matchingGroup?.categories.find(
            (category: any) =>
              (category.itemsResponseDtoList || []).some(
                (it: any) => it.itemId === item.itemId,
              ),
          );

          if (
            matchingCategory &&
            Array.isArray(matchingCategory.itemsResponseDtoList)
          ) {
            const categoryItems = matchingCategory.itemsResponseDtoList
              .filter(
                (it: any) =>
                  it.itemId !== item.itemId &&
                  (it.quantity === undefined || it.quantity > 0),
              )
              .slice(0, 4)
              .map((it: any) => ({
                ...it,
                category: matchingCategory.categoryName,
                categoryType: matchingGroup.categoryType,
              }));
            setRelatedItems(categoryItems);
          } else {
            setRelatedItems([]);
          }
        } else {
          if (state?.item) {
            loadedItem = state.item;
            setItemDetails(state.item);
            categoryTypeUpper = state.item.categoryType?.toUpperCase() || "";
          } else {
            Modal.info({
              title: "Item unavailable",
              content: "This item is currently sold out or unavailable.",
            });
            setTimeout(() => {
              navigate(-1);
            }, 1200);
          }
        }
      } else {
        console.error("Error fetching group items:", groupResResult.reason);
        if (state?.item) {
          loadedItem = state.item;
          setItemDetails(state.item);
          categoryTypeUpper = state.item.categoryType?.toUpperCase() || "";
        }
      }

      if (imagesResResult.status === "fulfilled") {
        setItemImages(imagesResResult.value.data || []);
        setCurrentImageIndex(0);
      } else {
        console.error("Error fetching images:", imagesResResult.reason);
        setItemImages([]);
      }

      // If item is precious metal (GOLD or SILVER), fetch rates
      const isPrecious = ["GOLD", "SILVER"].includes(categoryTypeUpper);
      if (isPrecious) {
        try {
          const ratesResponse = await axios.get(
            `${BASE_URL}/product-service/getAllGoldAndSilverRates?itemId=${id}`,
          );
          setGoldRateBreakdown(ratesResponse.data);
          await fetchSilverMakingRules(ratesResponse.data);
        } catch (ratesErr) {
          console.error("Error fetching gold/silver rates:", ratesErr);
          setGoldRateBreakdown(null);
        }
      } else {
        setGoldRateBreakdown(null);
        setSilverMakingRules([]);
        setShowGoldBreakdown(false);
      }

      await cartPromise;
    } catch (error) {
      console.error("Error loading page data:", error);
    } finally {
      setGoldRateLoading(false);
      setPageLoading(false);
    }
  };

  useEffect(() => {
    if (itemId) {
      setSilverOfferShown(false);
      loadAllPageData(itemId);
    }
  }, [itemId]);

  useEffect(() => {
    const isSilverCategory =
      itemDetails?.categoryType?.toUpperCase() === "SILVER";

    if (
      !pageLoading &&
      isSilverCategory &&
      itemDetails?.itemId &&
      !silverOfferShown
    ) {
      const timer = setTimeout(() => {
        setShowSilverOfferModal(true);
        setSilverOfferShown(true);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [
    itemDetails?.itemId,
    itemDetails?.categoryType,
    silverOfferShown,
    pageLoading,
  ]);

  useEffect(() => {
    if (showGoldBreakdown && breakdownRef.current) {
      setTimeout(() => {
        breakdownRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 100);
    }
  }, [showGoldBreakdown]);

  const fetchComboAddOns = async () => {
    try {
      const response = await customerApi.get(
        `${BASE_URL}/product-service/combo-offers`,
      );
      const comboItems = response.data?.content || [];

      const addOns = comboItems.flatMap((combo: any) => combo.items || []);

      if (addOns.length > 0) {
        setComboAddOnModal({ visible: false, items: [], itemCount: 0 });
      }
    } catch (err) {
      console.error("Error fetching combo offers:", err);
    }
  };

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  const handleRelatedItemClick = (item: Item) => {
    setItemDetails(item);
    setSilverOfferShown(false);
    fetchItemImages(item.itemId);
    navigate(`/main/itemsdisplay/${item.itemId}`, {
      state: { item },
      replace: true,
    });
  };

  const handleAddToCart = async (item: Item & { status?: string }) => {
    if (isGoldOrSilverItem(item)) {
      setOxyGoldModal({
        open: true,
        action: "add_to_cart",
        itemName: item.itemName,
      });
      return;
    }

    const accessToken = localStorage.getItem("accessToken");
    const userId = localStorage.getItem("userId");

    if (!accessToken || !userId) {
      message.warning("Please login to add items to the cart.");
      setTimeout(() => navigate("/whatapplogin"), 2000);
      return;
    }

    setLoadingItems((prev) => ({
      ...prev,
      items: { ...prev.items, [item.itemId]: true },
    }));

    try {
      const weight = parseFloat(String(item.weight ?? "0"));
      const isComboItem = item.status === "COMBO";

      const requestBody: any = {
        customerId: userId,
        itemId: item.itemId,
        quantity: 1,
      };

      if (item.status === "COMBO") {
        requestBody.status = "COMBO";
      }

      await customerApi.post(
        `${BASE_URL}/cart-service/cart/addAndIncrementCart`,
        requestBody,
      );

      await fetchCartData(item.itemId);

      if (!isComboItem) {
        try {
          const res = await customerApi.get(
            `${BASE_URL}/product-service/getComboInfo/${item.itemId}`,
          );
          const comboItems = res.data?.items || [];

          if (comboItems.length > 0) {
            const formattedItems = comboItems.map((i: any) => ({
              itemId: i.individualItemId,
              itemName: i.itemName,
              itemPrice: i.itemPrice,
              itemMrp: i.itemMrp ?? i.itemPrice,
              itemImage: i.imageUrl,
              weight: i.itemWeight,
              units: i.units,
              quantity: i.quantity ?? 1,
              status: "COMBO",
              title: i.itemName,
              image: i.imageUrl,
              description: "",
              path: "",
              icon: <ShoppingBag className="text-purple-600" />,
            }));

            setComboAddOnModal({
              visible: true,
              items: formattedItems,
              itemCount: formattedItems.length,
            });

            return;
          }
        } catch (error) {
          console.error("Error fetching combo info:", error);
        }
      }

      message.success("Item added to cart successfully.");
    } catch (error) {
      console.error("Error adding to cart:", error);
      message.error("Failed to add item to cart.");
    } finally {
      setLoadingItems((prev) => ({
        ...prev,
        items: { ...prev.items, [item.itemId]: false },
      }));
    }
  };

  const handleQuantityChange = async (item: Item, increment: boolean) => {
    const endpoint = increment
      ? `${BASE_URL}/cart-service/cart/addAndIncrementCart`
      : `${BASE_URL}/cart-service/cart/minusCartItem`;

    if (cartItems[item.itemId] === item.quantity && increment) {
      message.warning("Sorry, Maximum quantity reached.");
      return;
    }

    setLoadingItems((prev) => ({
      ...prev,
      items: { ...prev.items, [item.itemId]: true },
    }));

    try {
      if (!increment && cartItems[item.itemId] <= 1) {
        await customerApi.patch(`${BASE_URL}/cart-service/cart/minusCartItem`, {
          customerId,
          itemId: item.itemId,
        });
        message.success("Item removed from cart successfully.");
      } else {
        const requestData = { customerId, itemId: item.itemId };

        if (increment) {
          await customerApi.post(endpoint, requestData);
        } else {
          try {
            const patchRes = await customerApi.patch(endpoint, requestData);
            console.log("PATCH success:", patchRes.status, patchRes.data);
          } catch (error) {
            if (error instanceof AxiosError && error.response) {
              const { status, data } = error.response;
              console.warn("PATCH error response:", status, data);
              if (status === 200 || status === 204) {
                console.log("PATCH treated as error but actually succeeded.");
              } else {
                throw error;
              }
            } else {
              console.error("Network or unknown PATCH error:", error);
              throw error;
            }
          }
        }
      }

      setLoadingItems((prev) => ({
        ...prev,
        items: { ...prev.items, [item.itemId]: false },
      }));

      try {
        await fetchCartData(item.itemId);
      } catch (err) {
        console.error("Error fetching updated cart data:", err);
        message.error("Cart updated, but failed to refresh view.");
      }
    } catch (error) {
      console.error("Error updating quantity:", error);
      message.error("Error updating item quantity.");
      setLoadingItems((prev) => ({
        ...prev,
        items: { ...prev.items, [item.itemId]: false },
      }));
    }
  };

  // const handleSendMessage = async () => {
  //   if (!inputMessage.trim()) return;

  //   const newMessage = {
  //     id: messages.length,
  //     text: inputMessage,
  //     type: "sent" as const,
  //   };
  //   setMessages((prev) => [...prev, newMessage]);
  //   setInputMessage("");

  //   const mapTypeToRole = (type: any) => {
  //     if (type === "sent") return "user";
  //     if (type === "received") return "assistant";
  //     return "system";
  //   };

  //   const previousMessages = messages.map((msg) => ({
  //     role: mapTypeToRole(msg.type),
  //     content: msg.text,
  //   }));

  //   previousMessages.push({
  //     role: "user",
  //     content: newMessage.text,
  //   });

  //   const getLastAssistantMessage = (msgs: Message[]) => {
  //     return (
  //       [...msgs].reverse().find((msg) => msg.type === "received")?.text || ""
  //     );
  //   };

  //   const lastAssistantMessage = getLastAssistantMessage(messages);
  //   if (lastAssistantMessage) {
  //     previousMessages.push({
  //       role: "assistant",
  //       content: lastAssistantMessage,
  //     });
  //   }

  //   try {
  //     const response = await axios.post(
  //       "https://api.openai.com/v1/chat/completions",
  //       {
  //         model: "gpt-4-turbo",
  //         messages: previousMessages,
  //       },
  //       {
  //         headers: {
  //           Authorization: `Bearer ${apiKey}`,
  //           "Content-Type": "application/json",
  //         },
  //       }
  //     );

  //     setMessages((prev) => [
  //       ...prev,
  //       {
  //         id: messages.length + 2,
  //         text: response.data.choices[0].message.content,
  //         type: "system" as const,
  //       },
  //     ]);
  //   } catch (error) {
  //     console.error("Error getting AI response:", error);
  //     setMessages((prev) => [
  //       ...prev,
  //       {
  //         id: messages.length + 2,
  //         text: "Sorry, I couldn't process your request at the moment.",
  //         type: "system" as const,
  //       },
  //     ]);
  //   }
  // };

  // const handleChatView = (value: any) => {
  //   setShowChatSection(!showChatSection);
  //   if (messages.length == 0) {
  //     setMessages((prev) => [
  //       ...prev,
  //       {
  //         id: messages.length + 1,
  //         text: `What would you like to know about ${value} this product?`,
  //         type: "system" as const,
  //       },
  //     ]);
  //   }
  // };

  const gridCols =
    comboAddOnModal.itemCount === 1
      ? "grid-cols-1"
      : comboAddOnModal.itemCount === 2
        ? "grid-cols-2"
        : comboAddOnModal.itemCount <= 4
          ? "grid-cols-2 md:grid-cols-3"
          : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4";

  const handleChatView = async (productName: string) => {
    // Save current scroll position
    const currentScrollPosition = window.scrollY;
    setShowChatSection(true);

    const introMessage: Message = {
      id: messages.length,
      text: `Can you tell me about "${productName}"?`,
      content: `Can you tell me about "${productName}"?`,

      type: "sent",
      role: "user",
    };

    const updatedMessages = [introMessage];
    setMessages(updatedMessages);
    setLoading(true);

    try {
      const response = await axios.post(
        `${BASE_URL}/student-service/user/chat1`,
        updatedMessages,
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      const data = response.data;
      const isImageUrl = data.startsWith("http");

      const assistantReply: Message = {
        role: "assistant",
        content: data,
        isImage: isImageUrl,
        id: updatedMessages.length,
        text: isImageUrl ? "" : data, // show text unless it's an image
        type: "received",
      };

      setMessages([...updatedMessages, assistantReply]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages([
        ...updatedMessages,
        {
          id: updatedMessages.length,
          text: "❌ Sorry, I couldn't fetch product info right now.",
          type: "system",
          role: "assistant",
          content: "❌ Sorry, I couldn't fetch product info right now.",
        },
      ]);
    } finally {
      setLoading(false);
      // Restore scroll position after chat is opened
      window.scrollTo(0, currentScrollPosition);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    // Message shown to user: only original inputMessage
    const userMsg: Message = {
      role: "user",
      content: inputMessage, // user sees only original input
      text: inputMessage,
      id: messages.length,
      type: "sent",
    };

    // Prepare messages for backend with appended " Minimum 20 Words"
    const backendMessages = [
      ...messages,
      {
        ...userMsg,
        content: inputMessage + "Minimum 15 Words", // appended only for backend
      },
    ];

    // Update UI with original message only
    setMessages([...messages, userMsg]);
    setInputMessage("");
    setLoading(true);

    try {
      const response = await axios.post(
        `${BASE_URL}/student-service/user/chat1`,
        backendMessages,
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      const data = response.data;
      const isImageUrl = data.startsWith("http");

      const assistantReply: Message = {
        role: "assistant",
        content: data,
        text: isImageUrl ? "" : data,
        isImage: isImageUrl,
        id: messages.length + 1,
        type: "received",
      };

      setMessages((prev) => [...prev, assistantReply]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: messages.length + 1,
          text: "❌ Something went wrong. Please try again.",
          type: "system",
          role: "assistant",
          content: "❌ Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const calculateDiscount = (mrp: number, price: number) => {
    return Math.round(((mrp - price) / mrp) * 100);
  };

  const getStockStatus = (quantity: number) => {
    if (quantity === 0)
      return {
        text: "Sold Out",
        color:
          "bg-red- Valuable insights from xAI team members, directly to your inbox 100 text-red-600",
      };
    if (quantity <= 5)
      return {
        text: `Only ${quantity} left!`,
        color: "bg-yellow-100 text-yellow-600",
      };
    return { text: "In Stock", color: "bg-green-100 text-green-600" };
  };

  const isMaxStockReached = (item: Item) => {
    return cartItems[item.itemId] >= item.quantity;
  };

  const isItemUserAdded = (itemId: string): boolean => {
    return cartData.some(
      (cartItem) => cartItem.itemId === itemId && cartItem.status === "ADD",
    );
  };

  const handleOfferModalClose = () => {
    setOfferModal({ visible: false, content: "" });
  };

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) =>
      prev === 0 ? getAllImages().length - 1 : prev - 1,
    );
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) =>
      prev === getAllImages().length - 1 ? 0 : prev + 1,
    );
  };

  const getAllImages = () => {
    const images = [];

    if (itemDetails?.itemImage || itemDetails?.image) {
      images.push({
        imageId: "existing",
        imageUrl: itemDetails.itemImage || itemDetails.image,
        itemId: itemDetails.itemId,
      });
    }

    if (itemImages && itemImages.length > 0) {
      images.push(...itemImages);
    }

    return images;
  };

  const fetchGoldDetails = async (id: string) => {
    try {
      const [imagesResponse, urlsResponse] = await Promise.all([
        customerApi.get(
          `${BASE_URL}/product-service/imagePriceBasedOnItemId?itemId=${id}`,
        ),
        customerApi.get(
          `${BASE_URL}/product-service/goldUrsBasedOnItemId?itemId=${id}`,
        ),
      ]);

      const rawImages = imagesResponse.data?.list || [];
      const images: GoldImage[] = rawImages.map(
        (img: { images: string }, index: number) => ({
          id: `image-${index}`,
          imageUrl: img.images,
        }),
      );

      const urlsRaw = urlsResponse.data?.goLdUrls || "";
      const urls = urlsRaw
        .split(",")
        .map((url: string) => url.trim())
        .filter(Boolean);

      return { images, urls };
    } catch (error) {
      console.error("Error fetching gold details:", error);
      return { images: [], urls: [] };
    }
  };

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === "Escape" && fullscreenImage) {
        closeFullscreen();
      }
    };

    if (fullscreenImage) {
      document.addEventListener("keydown", handleKeyPress);
      return () => {
        document.removeEventListener("keydown", handleKeyPress);
      };
    }
  }, [fullscreenImage]);

  const openFullscreen = (image: GoldImage, index: number): void => {
    setFullscreenImage({ ...image, index });
    handleGoldPriceModalClose();
  };

  const closeFullscreen = (): void => {
    setFullscreenImage(null);
  };

  const handleComparePrices = async () => {
    if (!itemId) return;
    const { images, urls } = await fetchGoldDetails(itemId);
    setModalData({ images, urls });
    setGoldPriceModal({ visible: true, images, urls });
  };

  const goldItemIds = [
    "619bd23a-0267-46da-88da-30977037225a",
    "4fca7ab8-bfc6-446a-9405-1aba1912d90a",
  ];
  const isGoldItem = itemDetails?.categoryType
    ? ["GOLD", "SILVER"].includes(itemDetails.categoryType.toUpperCase())
    : false;

  const handleGoldPriceModalClose = () => {
    setGoldPriceModal({ visible: false, urls: [], images: [] });
  };

  if (pageLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50">
        <div className="px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
          {/* Breadcrumb skeleton */}
          <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 mb-6">
            <div className="h-4 w-14 bg-gray-200 rounded"></div>
            <div className="h-4 w-3 bg-gray-200 rounded"></div>
            <div className="h-4 w-20 bg-gray-200 rounded"></div>
            <div className="h-4 w-3 bg-gray-200 rounded"></div>
            <div className="h-4 w-24 bg-gray-200 rounded"></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Main Content Area */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                  {/* Image placeholder */}
                  <div>
                    <div className="aspect-square rounded-lg bg-gray-200 w-full"></div>
                    <div className="flex space-x-2 mt-4">
                      <div className="w-16 h-16 rounded-lg bg-gray-200 flex-shrink-0"></div>
                      <div className="w-16 h-16 rounded-lg bg-gray-200 flex-shrink-0"></div>
                      <div className="w-16 h-16 rounded-lg bg-gray-200 flex-shrink-0"></div>
                    </div>
                  </div>

                  {/* Details placeholder */}
                  <div className="space-y-4">
                    <div>
                      <div className="h-6 bg-gray-200 rounded w-3/4 mb-3"></div>
                      <div className="flex items-center space-x-2">
                        <div className="h-4 bg-gray-200 rounded w-24"></div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-baseline space-x-3">
                        <div className="h-8 bg-gray-200 rounded w-32"></div>
                        <div className="h-5 bg-gray-200 rounded w-20"></div>
                      </div>
                      <div className="h-4 bg-gray-200 rounded w-28"></div>
                    </div>

                    <div className="h-6 bg-gray-200 rounded-full w-24 mt-2"></div>

                    <div className="border-t border-gray-100 pt-4 space-y-3">
                      <div className="h-12 bg-gray-200 rounded-lg w-full"></div>
                      <div className="h-12 bg-gray-200 rounded-lg w-full"></div>
                    </div>
                  </div>
                </div>

                {/* Description placeholder */}
                <div className="mt-6 pt-5 border-t border-gray-100 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-28 mb-3"></div>
                  <div className="h-3.5 bg-gray-200 rounded w-full"></div>
                  <div className="h-3.5 bg-gray-200 rounded w-5/6"></div>
                  <div className="h-3.5 bg-gray-200 rounded w-4/6"></div>
                </div>

                {/* Price breakup placeholder */}
                <div className="mt-6 rounded-2xl border border-gray-100 overflow-hidden bg-gray-50/50 p-4 space-y-3">
                  <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                    <div className="h-5 bg-gray-200 rounded w-32"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                  </div>
                  <div className="space-y-2.5 pt-2">
                    <div className="flex justify-between">
                      <div className="h-4 bg-gray-200 rounded w-28"></div>
                      <div className="h-4 bg-gray-200 rounded w-16"></div>
                    </div>
                    <div className="flex justify-between">
                      <div className="h-4 bg-gray-200 rounded w-20"></div>
                      <div className="h-4 bg-gray-200 rounded w-14"></div>
                    </div>
                    <div className="flex justify-between">
                      <div className="h-4 bg-gray-200 rounded w-24"></div>
                      <div className="h-4 bg-gray-200 rounded w-16"></div>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-gray-200">
                      <div className="h-5 bg-gray-200 rounded w-28"></div>
                      <div className="h-5 bg-gray-200 rounded w-20"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Related Products Sidebar */}
            <div className="lg:col-span-4">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="h-5 bg-gray-200 rounded w-36 mb-4"></div>
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div
                      key={i}
                      className="border border-gray-100 rounded-lg p-4 flex space-x-3"
                    >
                      <div className="w-16 h-16 rounded-lg bg-gray-200 flex-shrink-0"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3.5 bg-gray-200 rounded w-1/2"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <style>{`
.invoice-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  background: #ffffff;
}

/* Header row */
.invoice-table thead th {
  padding: 11px 16px; 
  text-align: left;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #8a8a8a;
  background: #ffffff;
  border-bottom: 1px solid #ececec;
}

.invoice-table thead th:nth-child(2),
.invoice-table thead th:nth-child(3) {
  text-align: center;
}

.invoice-table thead th:last-child {
  text-align: right;
}

/* Body */
.invoice-table tbody td {
   padding: 14px 16px;  
  font-size: 15px; 
  color: #333333;
  background: #ffffff;
  border-bottom: 1px solid #f2f2f2;
  vertical-align: middle;
}

.invoice-table tbody tr:last-child td {
  border-bottom: none;
}

.invoice-table tbody td:first-child {
  font-weight: 600;
  color: #1a1a1a;
}

.invoice-table tbody td:nth-child(2),
.invoice-table tbody td:nth-child(3) {
  text-align: center;
  color: #555555;
  font-size: 15px;
  font-weight: 400;
}

.invoice-table tbody td:last-child {
  text-align: right;
  font-weight: 700;
  color: #1a1a1a;
  font-size: 16px;
  white-space: nowrap;
}

.invoice-table tbody tr:hover td {
  background: #fafafa;
}

/* Subtotal-style row (e.g. "Total" before GST) */
.invoice-table tbody tr.subtotal-line td {
  background: #f7f7f7;
  font-weight: 600;
  color: #1a1a1a;
}

/* Discount row */
.invoice-table tbody tr.discount-line td {
  color: #b0793a;
  font-weight: 600;
  font-size: 15px;
}

.invoice-table tbody tr.discount-line td:last-child {
  color: #c07d2e;
  font-size: 16px;
}

/* Grand Total */
.invoice-table tfoot td {
  padding: 20px 18px;
  font-size: 18px;
  font-weight: 700;
  color: #1a1a1a;
  background: #fdf6e9;
  border-top: 1px solid #f1e2bd;
}

.invoice-table tfoot td:last-child {
  text-align: right;
  font-size: 22px;
  font-weight: 800;
  color: #b8752f;
  white-space: nowrap;
}

/* Mobile */
@media (max-width: 640px) {
  .invoice-table thead th {
    padding: 11px 10px;
    font-size: 11px;
  }
  .invoice-table tbody td {
    padding: 14px 10px;
    font-size: 14px;
  }
  .invoice-table tbody td:nth-child(2),
  .invoice-table tbody td:nth-child(3) {
    font-size: 13px;
  }
  .invoice-table tbody td:last-child {
    font-size: 15px;
  }
  .invoice-table tfoot td {
    padding: 17px 10px;
    font-size: 15px;
  }
  .invoice-table tfoot td:last-child {
    font-size: 18px;
  }
}

.silver-offer-modal .ant-modal-content {
  border-radius: 32px;
  overflow: hidden;
  padding: 0;
  box-shadow: 0 25px 60px -12px rgba(88, 28, 135, 0.25), 0 8px 24px -8px rgba(0,0,0,0.08);
  border: 1px solid rgba(196, 181, 253, 0.35);
  animation: modalGlow 3s ease-in-out infinite;
}

@keyframes modalGlow {
  0%, 100% {
    box-shadow: 0 25px 60px -12px rgba(88, 28, 135, 0.25), 0 0 0 0 rgba(168, 85, 247, 0.15);
  }
  50% {
    box-shadow: 0 25px 70px -10px rgba(88, 28, 135, 0.35), 0 0 0 10px rgba(168, 85, 247, 0.06);
  }
}

@keyframes shimmerSweep {
  0% { transform: translateX(-150%) skewX(-15deg); }
  100% { transform: translateX(250%) skewX(-15deg); }
}

.silver-offer-shine {
  position: absolute;
  top: 0;
  left: 0;
  width: 40%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent);
  animation: shimmerSweep 3.5s ease-in-out infinite;
  pointer-events: none;
}

.silver-offer-modal .ant-modal-close {
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  background: rgba(255,255,255,0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease;
}

.silver-offer-modal .ant-modal-close:hover {
  background: rgba(255,255,255,0.95);
}

.silver-offer-modal .ant-modal-body {
  padding: 0;
}
`}</style>
      <Modal
        title="Special Offer!"
        open={offerModal.visible}
        onCancel={handleOfferModalClose}
        footer={[
          <button
            key="close"
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900"
            onClick={handleOfferModalClose}
          >
            Close
          </button>,
        ]}
        centered
        width="90%"
        style={{ maxWidth: "600px" }}
      >
        <div
          dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(offerModal.content),
          }}
        />
      </Modal>

      <div className="px-4 sm:px-6 lg:px-8 py-8">
        <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 sm:gap-2 text-xs sm:text-sm mb-6 text-gray-500">
          <button
            type="button"
            onClick={() => navigate("/main/dashboard/home")}
            className="inline-flex items-center gap-1 text-gray-500 hover:text-purple-600 font-medium transition-colors cursor-pointer bg-transparent border-0 p-0"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Home</span>
          </button>
          <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
          <button
            type="button"
            onClick={() => navigate("/main/dashboard/products")}
            className="inline-flex items-center text-gray-500 hover:text-purple-600 font-medium transition-colors cursor-pointer bg-transparent border-0 p-0"
          >
            Categories
          </button>
          <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
          <span
            className="text-purple-600 font-semibold truncate max-w-[200px] sm:max-w-xs md:max-w-md"
            title={itemDetails?.category || itemDetails?.itemName || "Kolam Rice"}
          >
            {itemDetails?.category || itemDetails?.itemName || "Kolam Rice"}
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                <div className="relative">
                  <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 relative">
                    {getAllImages().length > 0 ? (
                      <>
                        <img
                          src={resolveAskoxyUrl(
                            getAllImages()[currentImageIndex]?.imageUrl,
                          )}
                          alt={itemDetails?.itemName}
                          onClick={() =>
                            openFullscreen(
                              {
                                ...getAllImages()[currentImageIndex],
                                id: getAllImages()[currentImageIndex].imageId,
                              },
                              currentImageIndex,
                            )
                          }
                          onMouseMove={(e) => {
                            const rect =
                              e.currentTarget.getBoundingClientRect();
                            const x =
                              ((e.clientX - rect.left) / rect.width) * 100;
                            const y =
                              ((e.clientY - rect.top) / rect.height) * 100;
                            e.currentTarget.style.transformOrigin = `${x}% ${y}%`;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transformOrigin = "center";
                          }}
                          className="w-full h-full object-contain cursor-zoom-in transition-transform duration-300 ease-in-out hover:scale-[2]"
                        />

                        {getAllImages().length > 1 && (
                          <>
                            <button
                              onClick={handlePrevImage}
                              className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 rounded-full p-2 shadow-lg transition-all"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              onClick={handleNextImage}
                              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 rounded-full p-2 shadow-lg transition-all"
                            >
                              <ChevronRightIcon className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package2 className="w-16 h-16 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {getAllImages().length > 1 && (
                    <div className="flex space-x-2 mt-4 overflow-x-auto">
                      {getAllImages().map((image, index) => (
                        <button
                          key={image.imageId}
                          onClick={() => setCurrentImageIndex(index)}
                          className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                            currentImageIndex === index
                              ? "border-purple-500"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <img
                            src={resolveAskoxyUrl(image.imageUrl)}
                            alt={`${itemDetails?.itemName} ${index + 1}`}
                            className="w-full h-full object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* {itemDetails && goldItemIds.includes(itemDetails.itemId) && (
                    <div className="flex justify-center mt-4">
                      <button
                        onClick={handleComparePrices}
                        className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 px-6 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg"
                      >
                        <span>Compare Prices</span>
                      </button>
                    </div>
                  )}*/}
                </div>
                <div className="space-y-4">
                  <div>
                    <h1 className="text-lg font-bold text-gray-900 mb-2">
                      {itemDetails?.itemName}
                    </h1>
                    <div className="flex items-center space-x-2">
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className="w-4 h-4 fill-yellow-400 text-yellow-400"
                          />
                        ))}
                        <span className="ml-2 text-sm text-gray-600">
                          (4.8)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline space-x-3">
                      <span className="text-3xl font-bold text-purple-600">
                        ₹{itemDetails?.itemPrice}
                      </span>
                      {itemDetails?.itemMrp &&
                        itemDetails.itemMrp > itemDetails.itemPrice && (
                          <>
                            <span className="text-xl text-gray-500 line-through">
                              ₹{itemDetails.itemMrp}
                            </span>
                            <span className="px-2 py-1 bg-green-100 text-green-800 text-sm font-medium rounded">
                              {calculateDiscount(
                                itemDetails.itemMrp,
                                itemDetails.itemPrice,
                              )}
                              % OFF
                            </span>
                          </>
                        )}
                    </div>

                    {isGoldItem && goldRateBreakdown && (
                      <button
                        onClick={() => setShowGoldBreakdown((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-300 px-3 py-1.5 rounded-full transition-colors mt-1 w-fit"
                      >
                        <Info className="w-4 h-4" />
                        <span>View price breakdown</span>
                        {showGoldBreakdown ? (
                          <ChevronRight className="w-4 h-4 rotate-90 transition-transform" />
                        ) : (
                          <ChevronRight className="w-4 h-4 -rotate-90 transition-transform" />
                        )}
                      </button>
                    )}

                    <p className="text-sm text-gray-600">
                      Weight: {itemDetails?.itemWeight || itemDetails?.weight}
                      {itemDetails?.weightUnit || itemDetails?.units}
                    </p>
                  </div>
                  {itemDetails?.bmvCoins !== undefined &&
                    itemDetails.bmvCoins > 0 && (
                      <div className="inline-flex items-center bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 rounded-lg px-4 py-1 gap-2 mt-2 mb-2 shadow-md">
                        <span className="font-bold text-purple-700 text-base tracking-wider">
                          EARN:
                        </span>
                        <span className="font-bold text-purple-900 text-lg">
                          {itemDetails.bmvCoins}
                        </span>
                        <span className="text-xs font-semibold text-purple-700 uppercase">
                          BMVCOINS
                        </span>
                        <span title="BMVCOINS Info">
                          <Info
                            className="w-5 h-5 text-purple-500 cursor-pointer hover:text-purple-700 ml-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsBmvModalVisible(true);
                            }}
                          />
                        </span>
                      </div>
                    )}

                  {itemDetails && (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium">
                      <div
                        className={`px-3 py-1 rounded-full ${
                          getStockStatus(itemDetails.quantity).color
                        }`}
                      >
                        {getStockStatus(itemDetails.quantity).text}
                      </div>
                    </div>
                  )}

                  {/* {itemDetails && isGoldOrSilverItem(itemDetails) && (
                    <OxyGoldRedirectBanner className="my-4" />
                  )} */}

                  <div className="border-t pt-4">
                    {itemDetails && (
                      <div className="space-y-3">
                        {isItemUserAdded(itemDetails.itemId) ? (
                          <div className="flex items-center space-x-3">
                            <div className="flex items-center bg-purple-50 rounded-lg p-1">
                              <button
                                onClick={() =>
                                  handleQuantityChange(itemDetails, false)
                                }
                                disabled={
                                  loadingItems.items[itemDetails.itemId] ||
                                  localStorage.getItem("TypeLogin") === "Caller"
                                }
                                className="p-2 text-purple-600 hover:bg-purple-100 rounded-lg transition-colors disabled:opacity-50"
                              >
                                {loadingItems.items[itemDetails.itemId] ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Minus className="w-4 h-4" />
                                )}
                              </button>
                              <span className="px-4 py-2 font-medium text-purple-600">
                                {cartItems[itemDetails.itemId] || 0}
                              </span>
                              <button
                                onClick={() =>
                                  handleQuantityChange(itemDetails, true)
                                }
                                disabled={
                                  loadingItems.items[itemDetails.itemId] ||
                                  isMaxStockReached(itemDetails) ||
                                  localStorage.getItem("TypeLogin") === "Caller"
                                }
                                className="p-2 text-purple-600 hover:bg-purple-100 rounded-lg transition-colors disabled:opacity-50"
                              >
                                {loadingItems.items[itemDetails.itemId] ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Plus className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleAddToCart(itemDetails)}
                            disabled={
                              loadingItems.items[itemDetails.itemId] ||
                              itemDetails.quantity === 0 ||
                              localStorage.getItem("TypeLogin") === "Caller"
                            }
                            className="ab-06__btn ab-06__btn--cart w-full flex items-center justify-center py-3 sm:py-3.5 px-6 rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-50"
                          >
                            <span className="flex items-center justify-center gap-2">
                              {loadingItems.items[itemDetails.itemId] ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                              ) : (
                                <ShoppingCart className="w-5 h-5" />
                              )}
                              <span>
                                {itemDetails.quantity === 0
                                  ? "Sold Out"
                                  : "Add to Cart"}
                              </span>
                            </span>
                          </button>
                        )}

                        {/* Show Proceed to Checkout button only when user has items in cart */}
                        {isItemUserAdded(itemDetails.itemId) && (
                          <button
                            onClick={() => navigate("/main/mycart")}
                            className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-green-600 to-green-800 text-white py-3 px-6 rounded-lg hover:from-green-700 hover:to-green-900 transition-all transform hover:scale-105 mt-3"
                          >
                            <ShoppingCart className="w-5 h-5" />
                            <span>Proceed to Cart</span>
                          </button>
                        )}

                        {isMaxStockReached(itemDetails) && (
                          <div className="flex items-center space-x-2 text-yellow-600 bg-yellow-50 p-3 rounded-lg">
                            <AlertCircle className="w-4 h-4" />
                            <span className="text-sm">
                              Maximum available quantity reached
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* <button
                    onClick={() => handleChatView(itemDetails?.itemName ?? "")}
                    className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-800 text-white py-3 px-6 rounded-lg hover:from-blue-700 hover:to-blue-900 transition-all"
                  >
                    <Bot className="w-5 h-5" />
                    <span>Ask AI about this product</span>
                  </button> */}
                </div>
              </div>
              {(itemDetails?.itemDescription ||
                (itemDetails as any)?.description ||
                (itemDetails as any)?.desc) && (
                <div className="mt-5 pt-5 border-t border-slate-100 w-full">
                  <h3 className="font-semibold text-slate-800 text-sm mb-2 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-slate-400" />
                    Description
                  </h3>
                  <p className="text-slate-500 text-sm leading-relaxed w-full">
                    {itemDetails?.itemDescription ||
                      (itemDetails as any)?.description ||
                      (itemDetails as any)?.desc}
                  </p>
                </div>
              )}
              {isGoldItem &&
                showGoldBreakdown &&
                (() => {
                  const isSilverItem =
                    itemDetails?.categoryType?.toUpperCase() === "SILVER";

                  const metalLabel = isSilverItem ? "Silver" : "Gold";

                  const rawWeight =
                    itemDetails?.itemWeight ?? itemDetails?.weight;

                  const weightNum =
                    rawWeight !== undefined
                      ? parseFloat(String(rawWeight))
                      : null;

                  const weightUnit =
                    itemDetails?.weightUnit || itemDetails?.units || "";

                  /*
                   * ==========================================
                   * GST PERCENTAGE
                   * ==========================================
                   *
                   * Always take GST percentage from API.
                   * No hardcoded 3%.
                   */
                  const gstPercent = goldRateBreakdown?.gstPercentage ?? 0;

                  /*
                   * ==========================================
                   * SILVER VALUES FROM API
                   * ==========================================
                   *
                   * API response:
                   *
                   * itemPrice    = 2575
                   * gstAmount    = 77.25
                   * totalAmount  = 2652.25
                   * gstPercentage = 3
                   *
                   * We use these values directly.
                   */
                  const silverItemPrice = isSilverItem
                    ? (goldRateBreakdown?.itemPrice ?? 0)
                    : 0;

                  const silverGstAmount = isSilverItem
                    ? (goldRateBreakdown?.gstAmount ?? 0)
                    : 0;

                  const silverTotalAmount = isSilverItem
                    ? (goldRateBreakdown?.totalAmount ?? 0)
                    : 0;

                  /*
                   * ==========================================
                   * SILVER DISCOUNT
                   * ==========================================
                   *
                   * Discount from API discountAmount (or fallback to GST amount).
                   */
                  const silverDiscount = isSilverItem
                    ? goldRateBreakdown?.discountAmount !== undefined
                      ? goldRateBreakdown.discountAmount
                      : (goldRateBreakdown?.gstAmount ?? 0)
                    : 0;

                  /*
                   * ==========================================
                   * SILVER GRAND TOTAL
                   * ==========================================
                   *
                   * Total Amount - Discount Amount
                   */
                  const silverGrandTotal = isSilverItem
                    ? silverTotalAmount - silverDiscount
                    : 0;
                  const silverMakingChargeAmount = getSilverMakingCharge();

                  /*
                   * ==========================================
                   * RATE
                   * ==========================================
                   *
                   * Silver:
                   * API itemPrice / weight
                   *
                   * Gold:
                   * Existing calculation
                   */
                  const rate = isSilverItem
                    ? silverItemPrice && weightNum
                      ? (silverItemPrice / weightNum).toFixed(2)
                      : null
                    : goldRateBreakdown && weightNum
                      ? (goldRateBreakdown.itemPrice / weightNum).toFixed(2)
                      : null;

                  /*
                   * ==========================================
                   * GOLD SUBTOTAL
                   * ==========================================
                   *
                   * Keep existing Gold logic unchanged.
                   */
                  const goldSubtotal =
                    !isSilverItem && goldRateBreakdown
                      ? goldRateBreakdown.itemPrice +
                        goldRateBreakdown.makingAmount
                      : 0;

                  /*
                   * ==========================================
                   * FINAL GRAND TOTAL
                   * ==========================================
                   */
                  const grandTotal = (
                    isSilverItem
                      ? silverGrandTotal + silverMakingChargeAmount
                      : (goldRateBreakdown?.totalAmount ?? 0)
                  ).toFixed(2);

                  return (
                    <div
                      ref={breakdownRef}
                      className="mt-4 w-full rounded-2xl overflow-hidden shadow-lg"
                    >
                      {/* ==========================================
            HEADER
           ========================================== */}

                      <div className="relative px-5 py-4 bg-gradient-to-r from-amber-50 to-orange-50 border-b-2 border-amber-400 overflow-hidden">
                        <div className="relative flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                            <Gem className="w-5 h-5 text-amber-600" />
                          </div>

                          <div>
                            <h3 className="font-bold text-neutral-900 text-lg leading-tight">
                              Price Breakup
                            </h3>

                            <span className="text-xs text-neutral-500 font-medium">
                              {metalLabel}
                              {weightNum ? ` · ${weightNum}${weightUnit}` : ""}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* ==========================================
            LOADING
           ========================================== */}

                      {goldRateLoading ? (
                        <div className="flex items-center text-sm text-gray-500 p-5">
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Loading...
                        </div>
                      ) : goldRateBreakdown ? (
                        <div className="p-4 bg-white">
                          <table className="invoice-table">
                            <thead>
                              <tr>
                                <th>Component</th>
                                <th>Rate</th>
                                <th>Weight</th>
                                <th>Amount</th>
                              </tr>
                            </thead>

                            <tbody>
                              {/* ==========================================
                    SILVER / GOLD ITEM PRICE
                   ========================================== */}

                              <tr>
                                <td>
                                  {weightNum
                                    ? `${weightNum}${weightUnit} `
                                    : ""}
                                  {metalLabel}
                                </td>

                                <td>{rate ? `₹${rate}` : "-"}</td>

                                <td>
                                  {weightNum
                                    ? `${weightNum}${weightUnit}`
                                    : "-"}
                                </td>

                                <td>
                                  ₹
                                  {isSilverItem
                                    ? silverItemPrice.toFixed(2)
                                    : goldRateBreakdown.itemPrice.toFixed(2)}
                                </td>
                              </tr>

                              {/* ==========================================
                    GOLD MAKING CHARGES
                   ========================================== */}

                              {!isSilverItem && (
                                <tr>
                                  <td>
                                    Making Charges (
                                    {goldRateBreakdown.makingCharges}%)
                                  </td>

                                  <td>-</td>
                                  <td>-</td>

                                  <td>
                                    ₹{goldRateBreakdown.makingAmount.toFixed(2)}
                                  </td>
                                </tr>
                              )}

                              {/* ==========================================
                    GOLD GST
                   ========================================== */}

                              {!isSilverItem && (
                                <tr>
                                  <td>
                                    GST ({goldRateBreakdown.gstPercentage}
                                    %)
                                  </td>

                                  <td>-</td>
                                  <td>-</td>

                                  <td>
                                    ₹{goldRateBreakdown.gstAmount.toFixed(2)}
                                  </td>
                                </tr>
                              )}

                              {/* ==========================================
                    SILVER MAKING CHARGES
                   ========================================== */}

                              {isSilverItem && silverMakingChargeAmount > 0 && (
                                <tr>
                                  <td>Making Charges</td>
                                  <td>-</td>
                                  <td>-</td>
                                  <td>₹{silverMakingChargeAmount.toFixed(2)}</td>
                                </tr>
                              )}

                              {/* ==========================================
                    SILVER GST
                   ========================================== */}

                              {isSilverItem && (
                                <tr>
                                  <td>GST ({gstPercent}%)</td>

                                  <td>-</td>

                                  <td>-</td>

                                  <td>₹{silverGstAmount.toFixed(2)}</td>
                                </tr>
                              )}

                              {/* ==========================================
                    SILVER DISCOUNT (only when > 0)
                   ========================================== */}

                              {isSilverItem && silverDiscount > 0 && (
                                <>
                                  <tr className="subtotal-line">
                                    <td>Total</td>
                                    <td>-</td>
                                    <td>-</td>
                                    <td>₹{silverTotalAmount.toFixed(2)}</td>
                                  </tr>
                                  <tr className="discount-line">
                                    <td>
                                      <span className="flex items-center gap-1.5">
                                        <Tag className="w-3.5 h-3.5" />
                                        Discount
                                      </span>
                                    </td>

                                    <td>-</td>

                                    <td>-</td>

                                    <td>-₹{silverDiscount.toFixed(2)}</td>
                                  </tr>
                                </>
                              )}
                            </tbody>

                            {/* ==========================================
                  GRAND TOTAL
                 ========================================== */}

                            <tfoot>
                              <tr>
                                <td colSpan={3}>Grand Total</td>

                                <td>₹{grandTotal}</td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 p-5 bg-white">
                          Unable to load price breakdown.
                        </p>
                      )}
                    </div>
                  );
                })()}
            </div>
          </div>

          <div className="lg:col-span-4">
            {showChatSection ? (
              <div className="w-full max-w-sm md:max-w-md bg-white rounded-xl shadow-lg p-4 transition-all duration-300">
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-md font-semibold flex items-center gap-2 text-gray-800">
                    <MessageCircle className="w-5 h-5 text-purple-600" />
                    <span>Product Assistant</span>
                  </h3>
                  <button
                    onClick={() => setShowChatSection(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label="Close chat"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {/* Chat Body */}
                <div className="border rounded-lg flex flex-col h-[24rem] sm:h-[26rem] overflow-hidden">
                  {/* Messages Scroll Area */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${
                          message.type === "sent"
                            ? "justify-end"
                            : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-xs md:max-w-sm px-4 py-2 rounded-lg text-sm leading-snug break-words ${
                            message.type === "sent"
                              ? "bg-purple-600 text-white"
                              : message.type === "system"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          <ReactMarkdown className="prose prose-sm max-w-none">
                            {message.text}
                          </ReactMarkdown>
                        </div>
                      </div>
                    ))}
                    {/* Loading Indicator */}
                    {loading && (
                      <div className="text-center text-sm text-gray-500">
                        AI is thinking...
                      </div>
                    )}

                    {/* Auto-scroll anchor */}
                    <div ref={chatEndRef} />
                  </div>

                  <div className="border-t px-3 py-2">
                    <div className="flex items-center border rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-purple-500 transition-all">
                      <input
                        type="text"
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === "Enter" && handleSendMessage()
                        }
                        placeholder="Ask about this product..."
                        className="flex-1 text-sm outline-none bg-transparent placeholder-gray-400"
                        aria-label="Ask about product"
                      />

                      <button
                        onClick={handleSendMessage}
                        disabled={loading || inputMessage.trim() === ""}
                        className={`ml-2 transition-colors ${
                          inputMessage.trim()
                            ? "text-purple-600 hover:text-purple-800"
                            : "text-gray-300 cursor-not-allowed"
                        }`}
                        aria-label="Send message"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl p-6 shadow-sm sticky top-4">
                <h3 className="text-lg font-semibold mb-4">Related Products</h3>

                {relatedItems.length > 0 ? (
                  <div className="space-y-4">
                    {relatedItems.map((item) => (
                      <div
                        key={item.itemId}
                        className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                        onClick={() => handleRelatedItemClick(item)}
                      >
                        <div className="flex space-x-3">
                          <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                            {item.itemImage || item.image ? (
                              <img
                                src={resolveAskoxyUrl(
                                  item.itemImage || item.image,
                                )}
                                alt={item.itemName}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package2 className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 text-sm truncate">
                              {item.itemName}
                            </h4>
                            <p className="text-xs text-gray-500 mt-1">
                              {(item.itemWeight || item.weight) +
                                " " +
                                (item.weightUnit || item.units || "")}
                            </p>
                            <div className="flex items-center justify-between mt-2">
                              <span className="font-bold text-purple-600 text-sm">
                                ₹{item.itemPrice}
                              </span>
                              {item.itemMrp &&
                                item.itemMrp > item.itemPrice && (
                                  <span className="text-xs text-gray-500 line-through">
                                    ₹{item.itemMrp}
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Package2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500">No related products found</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        title="Compare Gold Prices"
        open={goldPriceModal.visible}
        onCancel={handleGoldPriceModalClose}
        footer={[
          <button
            key="close"
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg hover:from-blue-700 hover:to-blue-900"
            onClick={handleGoldPriceModalClose}
          >
            Close
          </button>,
        ]}
        centered
        width="90%"
        style={{ maxWidth: "600px" }}
      >
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Gold Item Images
            </h3>
            {goldPriceModal.images.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {goldPriceModal.images.map((image, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={resolveAskoxyUrl(image.imageUrl)}
                      alt={`Gold item ${index + 1}`}
                      className="w-full h-32 object-contain rounded-lg bg-gray-50 cursor-pointer transition-transform hover:scale-105"
                      onClick={() => openFullscreen(image, index)}
                    />
                    <div
                      className="absolute top-2 left-2 bg-black bg-opacity-50 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      onClick={() => openFullscreen(image, index)}
                    >
                      <Maximize2 size={16} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No additional images available.</p>
            )}
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Today Gold Price Comparison Links
            </h3>

            {goldPriceModal.urls.length > 0 ? (
              <ul className="space-y-2">
                {goldPriceModal.urls.map((url, index) => (
                  <li key={index}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 underline transition-colors"
                    >
                      {url}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500">
                No price comparison links available.
              </p>
            )}
          </div>
        </div>
      </Modal>

      {fullscreenImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-[9999]"
          onClick={closeFullscreen}
        >
          <div className="relative w-full h-full flex items-center justify-center p-4">
            <button
              className="absolute top-4 right-4 text-white hover:text-gray-300 z-10 bg-black bg-opacity-50 rounded-full p-2 transition-colors"
              onClick={closeFullscreen}
              title="Close fullscreen"
            >
              <X size={24} />
            </button>

            <div className="absolute top-4 left-4 text-white bg-black bg-opacity-50 px-3 py-1 rounded text-sm">
              Press ESC to close
            </div>

            <img
              src={resolveAskoxyUrl(fullscreenImage.imageUrl)}
              alt={`Gold item ${fullscreenImage.index + 1} - Fullscreen`}
              className="max-w-full max-h-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />

            {/* <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white bg-black bg-opacity-50 px-4 py-2 rounded-lg">
              Image {fullscreenImage.index + 1} of {modalData.images.length}
            </div> */}

            {modalData.images.length > 1 && (
              <>
                {fullscreenImage.index > 0 && (
                  <button
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 bg-black bg-opacity-50 rounded-full p-3 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      const prevIndex = fullscreenImage.index - 1;
                      setFullscreenImage({
                        ...modalData.images[prevIndex],
                        index: prevIndex,
                      });
                    }}
                    title="Previous image"
                  >
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M15 18L9 12L15 6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                )}

                {fullscreenImage.index < modalData.images.length - 1 && (
                  <button
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 bg-black bg-opacity-50 rounded-full p-3 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextIndex = fullscreenImage.index + 1;
                      setFullscreenImage({
                        ...modalData.images[nextIndex],
                        index: nextIndex,
                      });
                    }}
                    title="Next image"
                  >
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M9 18L15 12L9 6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <Modal
        open={comboAddOnModal.visible}
        onCancel={() => {
          setComboAddOnModal({ visible: false, items: [], itemCount: 0 });
          setHasAddedComboAddOn(false);
        }}
        footer={null}
        centered
        title={
          <div className="text-center">
            <h3 className="text-lg font-bold text-purple-700 mb-1">
              Special Offer Add-on
            </h3>
            <p className="text-xs text-gray-600">
              Choose your favorite add-on and save more!
            </p>
          </div>
        }
        className="special-offer-modal"
        width={
          comboAddOnModal.itemCount === 1
            ? 300
            : comboAddOnModal.itemCount === 2
              ? 500
              : 700
        }
      >
        <div className={`grid gap-4 ${gridCols}`}>
          {comboAddOnModal.items.map((addonItem) => {
            // Calculate discount percentage (assuming you have itemMRP field)
            const discountPercentage = addonItem.itemMrp
              ? Math.round(
                  ((addonItem.itemMrp - addonItem.itemPrice) /
                    addonItem.itemMrp) *
                    100,
                )
              : 0;

            return (
              <div
                key={addonItem.itemId}
                className="bg-white border-2 border-purple-100 rounded-lg p-3 shadow-sm hover:shadow-lg transition-all duration-300 hover:border-purple-300 relative overflow-hidden"
              >
                {/* Discount Badge */}
                {discountPercentage > 0 && (
                  <div className="absolute top-2 left-2 bg-gradient-to-r from-green-500 to-green-600 text-white px-1.5 py-0.5 rounded-full text-xs font-bold z-10">
                    {discountPercentage}% OFF
                  </div>
                )}

                {/* Selection Badge */}
                {hasAddedComboAddOn && (
                  <div className="absolute top-2 right-2 bg-purple-600 text-white rounded-full p-1 z-10">
                    <svg
                      className="w-2.5 h-2.5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                )}

                {/* Square Image Container */}
                <div className="relative mb-2">
                  <div className="w-4/5 aspect-square mx-auto bg-gradient-to-br from-purple-50 to-purple-100 rounded-md overflow-hidden border border-purple-100">
                    {addonItem.itemImage ? (
                      <img
                        src={resolveAskoxyUrl(addonItem.itemImage)}
                        alt={addonItem.itemName}
                        className="w-full h-full object-contain p-1.5"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = "none";
                          const parent = target.parentElement;
                          if (parent) {
                            const fallback =
                              parent.querySelector(".fallback-icon");
                            if (fallback) {
                              (fallback as HTMLElement).style.display = "flex";
                            }
                          }
                        }}
                      />
                    ) : null}
                    <div
                      className="fallback-icon absolute inset-0 w-full h-full items-center justify-center text-purple-300"
                      style={{ display: addonItem.itemImage ? "none" : "flex" }}
                    >
                      <svg
                        className="w-10 h-10"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Product Info */}
                <div className="text-center">
                  <h4 className="font-semibold text-gray-800 text-sm mb-2 line-clamp-2 min-h-[2rem]">
                    {addonItem.itemName}
                  </h4>

                  {/* Price Section */}
                  <div className="mb-3">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <span className="text-purple-600 font-bold text-lg">
                        ₹{addonItem.itemPrice}
                      </span>
                      {addonItem.itemMrp &&
                        addonItem.itemMrp > addonItem.itemPrice && (
                          <span className="text-gray-500 text-xs line-through">
                            ₹{addonItem.itemMrp}
                          </span>
                        )}
                    </div>

                    {/* Savings Info */}
                    {addonItem.itemMrp &&
                      addonItem.itemMrp > addonItem.itemPrice && (
                        <div className="text-green-600 text-xs font-medium">
                          You save ₹{addonItem.itemMrp - addonItem.itemPrice}
                        </div>
                      )}
                  </div>

                  {/* Add Button */}
                  <motion.button
                    whileHover={{ scale: hasAddedComboAddOn ? 1 : 1.02 }}
                    whileTap={{ scale: hasAddedComboAddOn ? 1 : 0.98 }}
                    className={`w-full py-2 rounded-md font-medium text-xs transition-all duration-200 ${
                      hasAddedComboAddOn
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white shadow-md hover:shadow-lg"
                    }`}
                    onClick={() => {
                      if (!hasAddedComboAddOn) {
                        handleAddToCart({
                          ...(addonItem as Item),
                          status: "COMBO",
                        });
                        setHasAddedComboAddOn(true);
                        setComboAddOnModal({
                          visible: false,
                          items: [],
                          itemCount: 0,
                        });
                      } else {
                        message.warning(
                          "You can only select one optional add-on.",
                        );
                      }
                    }}
                    disabled={hasAddedComboAddOn}
                  >
                    {hasAddedComboAddOn ? (
                      <span className="flex items-center justify-center gap-1.5">
                        <svg
                          className="w-3 h-3"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Add-on Selected
                      </span>
                    ) : (
                      "Add Add-on"
                    )}
                  </motion.button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer Info */}
        <div className="text-center p-3 bg-gray-50 mx-3 mb-3 rounded-md">
          <p className="text-xs text-gray-600">
            <span className="font-medium">🎉 Special Offer:</span> Add any item
            to your combo and enjoy exclusive discounts!
          </p>
        </div>
      </Modal>

      <Modal
        title={
          <span className="text-xl sm:text-2xl font-extrabold text-purple-700 flex items-center gap-2">
            BMVCOINS Info
          </span>
        }
        open={isBmvModalVisible}
        onCancel={() => setIsBmvModalVisible(false)}
        footer={null}
        centered
      >
        <div className="text-gray-700 text-sm space-y-5 pb-2">
          {/* MAIN: Show GET coins and INR conversion as BIG highlight */}
          {typeof itemDetails?.bmvCoins === "number" &&
          itemDetails.bmvCoins > 0 ? (
            <div className="text-center mb-3">
              {/* MAIN VALUE */}
              <div className="inline-block bg-gradient-to-br from-purple-100 via-purple-50 to-white border border-purple-300 rounded-2xl px-8 py-6 shadow-sm mb-2">
                <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-purple-800">
                  Get{" "}
                  <span className="text-purple-700">
                    {itemDetails.bmvCoins}
                  </span>{" "}
                  coins
                  <span className="mx-2 text-purple-400 text-2xl font-semibold">
                    =
                  </span>
                  <span className="text-green-700 font-bold">
                    ₹{(itemDetails.bmvCoins * 0.02).toFixed(2)}
                  </span>
                </div>
              </div>
              {/* FUTURE VALUE */}
              <div className="mt-2 text-xs sm:text-sm text-purple-800 bg-purple-50 rounded-lg py-2 px-4 inline-block shadow-sm font-medium">
                <span className="underline decoration-dotted">
                  Future value :
                </span>
                <span className="text-base sm:text-lg font-bold text-purple-900 ml-1">
                  ₹{itemDetails.bmvCoins}
                </span>
                <span className="text-yellow-500 font-extrabold ml-1">*</span>
              </div>
              <div className="italic text-xs text-gray-400 mt-1">
                (*No guarantee on future value)
              </div>
            </div>
          ) : (
            <div className="text-center mb-3">
              <div className="inline-block bg-gradient-to-br from-purple-100 via-purple-50 to-white border border-purple-300 rounded-2xl px-8 py-6 shadow-sm mb-2">
                <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-purple-800">
                  Get <span className="text-purple-700">1,000</span> coins
                  <span className="mx-2 text-purple-400 text-2xl font-semibold">
                    =
                  </span>
                  <span className="text-green-700 font-bold">₹20.00</span>
                </div>
              </div>
              <div className="mt-2 text-xs sm:text-sm text-purple-800 bg-purple-50 rounded-lg py-2 px-4 inline-block shadow-sm font-medium">
                <span className="underline decoration-dotted">
                  Future value :
                </span>
                <span className="text-base sm:text-lg font-bold text-purple-900 ml-1">
                  ₹1,000
                </span>
                <span className="text-yellow-500 font-extrabold ml-1">*</span>
              </div>
              <div className="italic text-xs text-gray-400 mt-1">
                (*No guarantee on future value)
              </div>
            </div>
          )}

          <div className="border-t border-purple-200 my-4" />

          <div className="font-medium text-purple-700 text-base mb-1">
            Redemption & Usage
          </div>
          <ul className="list-none space-y-2 pl-0">
            <li className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-purple-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span>Transfer to friends and family</span>
            </li>
            <li className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-purple-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span>Share with other ASKOXY.AI users</span>
            </li>
            <li className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-purple-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span>Use on non-GST items</span>
            </li>
          </ul>

          <div className="mt-2 text-xs text-gray-500">
            <span className="font-semibold text-purple-700">Note:</span> Minimum
            redemption amount applies
          </div>
        </div>
      </Modal>

      <Footer />
      {/* <Modal
        open={showSilverOfferModal}
        onCancel={() => setShowSilverOfferModal(false)}
        footer={null}
        centered
        width={420}
        style={{ maxWidth: "calc(100vw - 32px)", margin: "0 auto" }}
        closeIcon={<X className="w-4 h-4 text-slate-500" />}
        className="silver-offer-modal"
      >
        {(() => {
          const silverBasePrice =
            goldRateBreakdown?.itemPrice || itemDetails?.itemPrice || 0;
          const gstPercent = goldRateBreakdown?.gstPercentage || 3;
          const silverGstCalc =
            goldRateBreakdown?.gstAmount ||
            (silverBasePrice * gstPercent) / 100;
          const silverGstDiscount =
            goldRateBreakdown?.discountAmount !== undefined
              ? goldRateBreakdown.discountAmount
              : silverGstCalc;
          const silverTotalCalc =
            goldRateBreakdown?.totalAmount || silverBasePrice + silverGstCalc;
          const silverMakingChargeAmount = getSilverMakingCharge();
          const finalPayable =
            silverTotalCalc - silverGstDiscount + silverMakingChargeAmount;

          return (
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden rounded-[28px] bg-gradient-to-b from-purple-50 via-white to-amber-50/40 ring-1 ring-purple-200/60"
            >
              <div className="silver-offer-shine" />

             
              <motion.div
                animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.55, 0.35] }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-purple-200/50 blur-3xl pointer-events-none"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1], opacity: [0.25, 0.45, 0.25] }}
                transition={{
                  duration: 4.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.5,
                }}
                className="absolute -bottom-10 -right-10 w-40 h-40 rounded-full bg-amber-200/40 blur-3xl pointer-events-none"
              />

          
              <motion.div
                animate={{
                  y: [0, -8, 0],
                  rotate: [0, 15, 0],
                  opacity: [0.6, 1, 0.6],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute top-6 left-7 text-purple-400 pointer-events-none"
              >
                <Sparkles className="w-5 h-5" />
              </motion.div>
              <motion.div
                animate={{
                  y: [0, 10, 0],
                  rotate: [0, -15, 0],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 3.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.6,
                }}
                className="absolute top-8 right-8 text-amber-400 pointer-events-none"
              >
                <Sparkles className="w-4 h-4" />
              </motion.div>

              <div className="relative pt-8 pb-6 px-6 text-center">
               
                <div className="relative mx-auto mb-3.5 w-16 h-16 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 6,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                    className="absolute -inset-1 rounded-full bg-[conic-gradient(from_0deg,#a855f7,#f59e0b,#a855f7)] opacity-60 blur-md"
                  />
                  <motion.div
                    animate={{ scale: [1, 1.35, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-purple-300 to-amber-300"
                  />
                  <motion.div
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 18,
                    }}
                    className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 via-fuchsia-600 to-indigo-600 flex items-center justify-center shadow-xl shadow-purple-200"
                  >
                    <Gem className="w-7 h-7 text-white" />
                  </motion.div>
                </div>

              
                <motion.h2
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="text-2xl font-black bg-gradient-to-r from-purple-700 via-fuchsia-600 to-indigo-600 bg-clip-text text-transparent mb-2 tracking-tight"
                >
                  GST Waiver on Silver Purchases🎉
                </motion.h2>

               
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-emerald-50/90 border border-emerald-200/90 rounded-2xl py-2.5 px-3.5 mb-3.5 text-center shadow-xs"
                >
                  <p className="text-sm font-black text-emerald-950 leading-snug">
                    ✨ Exclusive for <span className="text-emerald-700 underline decoration-emerald-400 decoration-2">Silver Purchases</span>
                  </p>
                  <p className="text-xs font-semibold text-emerald-800/90 mt-0.5">
                    Enjoy a GST Waiver on Silver Purchases with ASKOXY.AI!
                  </p>
                </motion.div>

             
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.25 }}
                  className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-3.5 mb-3.5 text-left space-y-1.5 text-xs shadow-xs"
                >
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="font-medium">Silver Price</span>
                    <span className="font-bold text-slate-900">
                      ₹{silverBasePrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="font-medium">GST ({gstPercent}%)</span>
                    <span className="font-bold text-slate-900">
                      ₹{silverGstCalc.toFixed(2)}
                    </span>
                  </div>
                  {silverMakingChargeAmount > 0 && (
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="font-medium">Making Charges</span>
                      <span className="font-bold text-emerald-700">
                        ₹{silverMakingChargeAmount.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-slate-700 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="font-bold text-slate-900">
                        Askoxy.ai GST Waiver:
                      </span>
                    </div>
                    <span className="text-sm font-black text-emerald-600">
                      -₹{silverGstDiscount.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-2.5 py-1.5 font-medium">
                    <span>Your Final Payable</span>
                    <span className="font-bold text-emerald-700">
                      ₹{finalPayable.toFixed(2)}
                    </span>
                  </div>
                </motion.div>

              
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex items-center justify-center gap-2 mb-4 flex-wrap"
                >
                  <span className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 rounded-full px-3 py-1 text-xs font-bold text-slate-800">
                    <Gem className="w-3.5 h-3.5 text-purple-600" />
                    Valid Only on Silver
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    100% Tax Covered
                  </span>
                </motion.div>

             
                <motion.button
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  whileHover={{
                    scale: 1.02,
                    boxShadow: "0 12px 24px -8px rgba(147, 51, 234, 0.4)",
                  }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowSilverOfferModal(false)}
                  className="relative overflow-hidden w-full py-3 rounded-full font-bold text-sm text-white bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 shadow-lg shadow-purple-200 transition-all cursor-pointer"
                >
                  <span className="absolute inset-0 -translate-x-full hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                  Awesome, Got It!
                </motion.button>
              </div>
            </motion.div>
          );
        })()}
      </Modal> */}

      <OxyGoldRedirectModal
        open={oxyGoldModal.open}
        onClose={() => setOxyGoldModal((prev) => ({ ...prev, open: false }))}
        action={oxyGoldModal.action}
        itemName={oxyGoldModal.itemName}
      />
    </div>
  );
};

export default ItemDisplayPage;
