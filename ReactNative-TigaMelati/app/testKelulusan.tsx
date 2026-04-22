import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  SafeAreaView,
  Dimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";

interface Question {
  id: number;
  text: string;
  options: string[];
}

type RootStackParamList = {
  ScoreTest: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

const TestKelulusan: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();

  // Sample test questions
  const questions: Question[] = [
    {
      id: 1,
      text: "Arrange the following words into the correct sentence:",
      options: [
        "I think that is different",
        "think that is different",
        "different that is I think",
        "I think is that different",
      ],
    },
    {
      id: 2,
      text: "Choose the correct form of the verb:",
      options: [
        "She has been working here since 2010",
        "She have been working here since 2010",
        "She working here since 2010",
        "She works here since 2010",
      ],
    },
    {
      id: 3,
      text: "Select the correct preposition:",
      options: [
        "We arrived at the station on time",
        "We arrived to the station on time",
        "We arrived in the station on time",
        "We arrived the station on time",
      ],
    },
  ];

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showQuestionNumbers, setShowQuestionNumbers] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>(
    Array(questions.length).fill(null)
  );
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  const handleOptionSelect = (optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = optionIndex;
    setAnswers(newAnswers);
  };

  const handleClearChoice = () => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = null;
    setAnswers(newAnswers);
  };

  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handleQuestionNumberClick = (index: number) => {
    setCurrentQuestionIndex(index);
    setShowQuestionNumbers(false);
  };

  const handleFinish = () => {
    setShowConfirmModal(true);
  };

  const handleConfirmFinish = () => {
    // Navigate to score page
    navigation.navigate("ScoreTest");
  };

  const toggleQuestionNumbers = () => {
    setShowQuestionNumbers(!showQuestionNumbers);
  };

  // Calculate progress
  const progressPercentage =
    (answers.filter((answer) => answer !== null).length / questions.length) *
    100;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.cardContainer}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity
              onPress={toggleQuestionNumbers}
              style={styles.questionNumberButton}
            >
              <Text style={styles.questionNumberButtonText}>
                {currentQuestionIndex + 1}
              </Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              Question {currentQuestionIndex + 1}/{questions.length}
            </Text>
          </View>

          {/* Question numbers dropdown */}
          {showQuestionNumbers && (
            <View style={styles.numbersDropdown}>
              <View style={styles.numbersGrid}>
                {questions.map((question, index) => (
                  <TouchableOpacity
                    key={question.id}
                    onPress={() => handleQuestionNumberClick(index)}
                    style={[
                      styles.numberButton,
                      answers[index] !== null
                        ? styles.answeredNumber
                        : styles.unansweredNumber,
                      currentQuestionIndex === index && styles.currentNumber,
                    ]}
                  >
                    <Text
                      style={
                        answers[index] !== null
                          ? styles.answeredNumberText
                          : styles.unansweredNumberText
                      }
                    >
                      {index + 1}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Question */}
        <ScrollView style={styles.content}>
          <Text style={styles.questionText}>{currentQuestion.text}</Text>

          {/* Options */}
          <View style={styles.optionsContainer}>
            {currentQuestion.options.map((option, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => handleOptionSelect(index)}
                style={[
                  styles.optionCard,
                  answers[currentQuestionIndex] === index &&
                    styles.selectedOption,
                ]}
              >
                <View style={styles.optionContent}>
                  <View
                    style={[
                      styles.radioButton,
                      answers[currentQuestionIndex] === index &&
                        styles.radioButtonSelected,
                    ]}
                  >
                    {answers[currentQuestionIndex] === index && (
                      <View style={styles.radioButtonInner} />
                    )}
                  </View>
                  <Text style={styles.optionText}>{option}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Clear choice button */}
          <View style={styles.clearButtonContainer}>
            <TouchableOpacity
              onPress={handleClearChoice}
              disabled={answers[currentQuestionIndex] === null}
              style={[
                styles.clearButton,
                answers[currentQuestionIndex] === null && styles.disabledButton,
              ]}
            >
              <Text
                style={[
                  styles.clearButtonText,
                  answers[currentQuestionIndex] === null &&
                    styles.disabledButtonText,
                ]}
              >
                Clear my choice
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Navigation buttons */}
        <View style={styles.navigationContainer}>
          <TouchableOpacity
            onPress={handleBack}
            disabled={currentQuestionIndex === 0}
            style={[
              styles.navigationButton,
              styles.backButton,
              currentQuestionIndex === 0 && styles.disabledButton,
            ]}
          >
            <Text
              style={[
                styles.navigationButtonText,
                currentQuestionIndex === 0 &&
                  styles.disabledNavigationButtonText,
              ]}
            >
              Back
            </Text>
          </TouchableOpacity>

          {isLastQuestion ? (
            <TouchableOpacity
              onPress={handleFinish}
              style={[styles.navigationButton, styles.finishButton]}
            >
              <Text style={styles.navigationButtonText}>Finish</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={handleNext}
              style={[styles.navigationButton, styles.nextButton]}
            >
              <Text style={styles.navigationButtonText}>Next</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBarContainer}>
        <View
          style={[styles.progressBar, { width: `${progressPercentage}%` }]}
        />
      </View>
      <Text style={styles.progressText}>
        Progress: {answers.filter((answer) => answer !== null).length}/
        {questions.length} questions answered
      </Text>

      {/* Confirmation modal */}
      <Modal visible={showConfirmModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                Are you sure want to finish?
              </Text>
              <Text style={styles.modalDescription}>
                You can't go back to change your answers after this.
              </Text>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                onPress={() => setShowConfirmModal(false)}
                style={[styles.modalButton, styles.modalCancelButton]}
              >
                <Text style={styles.modalCancelButtonText}>No</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleConfirmFinish}
                style={[styles.modalButton, styles.modalConfirmButton]}
              >
                <Text style={styles.modalConfirmButtonText}>Yes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const { width } = Dimensions.get("window");
const numColumns = 5;
const tileSize = (width - 80) / numColumns;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f2f2f2",
    padding: 16,
  },
  cardContainer: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 12,
    boxShadow: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: "hidden",
  },
  header: {
    backgroundColor: "#20B2AA",
    padding: 16,
    zIndex: 1,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  questionNumberButton: {
    width: 40,
    height: 40,
    backgroundColor: "#1A9A92",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  questionNumberButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
  headerTitle: {
    color: "white",
    fontWeight: "bold",
    fontSize: 18,
  },
  numbersDropdown: {
    position: "absolute",
    top: 64,
    left: 16,
    backgroundColor: "white",
    borderRadius: 8,
    padding: 16,
    boxShadow: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 2,
    width: 250,
  },
  numbersGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    marginHorizontal: -4,
  },
  numberButton: {
    width: tileSize,
    height: tileSize,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    margin: 4,
  },
  answeredNumber: {
    backgroundColor: "#20B2AA",
  },
  unansweredNumber: {
    backgroundColor: "#E0F7FA",
  },
  currentNumber: {
    borderWidth: 2,
    borderColor: "#1A9A92",
  },
  answeredNumberText: {
    color: "white",
    fontWeight: "bold",
  },
  unansweredNumberText: {
    color: "#1A9A92",
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  questionText: {
    fontSize: 16,
    color: "#333",
    marginBottom: 24,
  },
  optionsContainer: {
    marginBottom: 16,
  },
  optionCard: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    padding: 16,
    marginBottom: 10,
    backgroundColor: "white",
  },
  selectedOption: {
    borderColor: "#20B2AA",
    backgroundColor: "#E0F7FA",
  },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#BDBDBD",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  radioButtonSelected: {
    borderColor: "#20B2AA",
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#20B2AA",
  },
  optionText: {
    fontSize: 14,
    color: "#333",
    flex: 1,
  },
  clearButtonContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  clearButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#20B2AA",
    borderRadius: 8,
  },
  clearButtonText: {
    color: "#20B2AA",
    fontSize: 14,
  },
  navigationContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  navigationButton: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  backButton: {
    backgroundColor: "#757575",
  },
  nextButton: {
    backgroundColor: "#20B2AA",
  },
  finishButton: {
    backgroundColor: "#4CAF50",
  },
  navigationButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
  },
  disabledButton: {
    backgroundColor: "#E0E0E0",
    borderColor: "#E0E0E0",
  },
  disabledButtonText: {
    color: "#9E9E9E",
  },
  disabledNavigationButtonText: {
    color: "#9E9E9E",
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: "#E0E0E0",
    borderRadius: 4,
    marginTop: 16,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#20B2AA",
  },
  progressText: {
    fontSize: 12,
    color: "#757575",
    marginTop: 4,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: "80%",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
  },
  modalContent: {
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: "#757575",
    textAlign: "center",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "center",
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    marginHorizontal: 8,
  },
  modalCancelButton: {
    backgroundColor: "#F5F5F5",
  },
  modalConfirmButton: {
    backgroundColor: "#20B2AA",
  },
  modalCancelButtonText: {
    color: "#333",
    fontWeight: "bold",
  },
  modalConfirmButtonText: {
    color: "white",
    fontWeight: "bold",
  },
});

export default TestKelulusan;
