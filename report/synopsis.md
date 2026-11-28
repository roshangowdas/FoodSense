# Project Synopsis: FoodSense

## 1. Project Title
FoodSense: Predictive Analytics for Sustainable Food Demand and Waste Optimization

## 2. Objective
To minimize daily food waste in university and college cafeterias by dynamically recommending optimal, personalized food portion sizes for students using Machine Learning.

## 3. Introduction
Cafeterias frequently struggle with inaccurate demand forecasting and standardized portion sizes, resulting in massive food waste, economic loss, and environmental harm. FoodSense addresses this inefficiency by creating a data-driven bridge between student dietary habits and cafeteria food distribution.

## 4. Methodology
The project is built on a scalable microservice architecture:
- **Data Collection & Interface:** A React.js frontend provides an interactive Student Dashboard where users manage their dietary preferences and request meals.
- **Backend Processing:** A Node.js and Express.js backend handles business logic, securely manages user profiles in a MongoDB database, and orchestrates API requests.
- **Predictive Analytics:** A Python and FastAPI service utilizes Scikit-Learn to process incoming student traits and historical consumption data, inferring highly accurate, personalized portion quantities in real-time.

## 5. Expected Outcome
By implementing FoodSense, cafeterias can expect a significant reduction in food waste and operational costs while providing students with personalized meal portions, ultimately fostering a more sustainable, eco-friendly, and efficient food service ecosystem.
