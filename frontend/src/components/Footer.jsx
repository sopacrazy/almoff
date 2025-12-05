import { Box, Text } from "@chakra-ui/react";

const Footer = () => {
  return (
    <Box bg="gray.100" py={4} textAlign="center">
      <Text fontSize="sm" color="gray.600">
        © {new Date().getFullYear()} Sistema de Almoxarifado
      </Text>
    </Box>
  );
};

export default Footer;
