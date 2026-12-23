import React from 'react';
import {
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Typography,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

function PatientList({ patients, onSelectPatient }) {
  if (patients.length === 0) {
    return (
      <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="text.secondary">目前沒有住民資料</Typography>
      </Paper>
    );
  }

  return (
    <Paper variant="outlined">
      <List disablePadding>
        {patients.map((patient, index) => (
          <React.Fragment key={patient.id}>
            {index > 0 && <Divider component="li" />}
            <ListItem disablePadding>
              <ListItemButton onClick={() => onSelectPatient(patient)}>
                <ListItemIcon>
                  <PersonIcon color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary={patient.name}
                  secondary={`住民編號 #${patient.id}`}
                />
                <ChevronRightIcon color="action" />
              </ListItemButton>
            </ListItem>
          </React.Fragment>
        ))}
      </List>
    </Paper>
  );
}

export default PatientList;
